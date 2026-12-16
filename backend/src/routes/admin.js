const express = require('express');
const { query, getClient } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate, requireRole('admin'));

// GET /api/admin/overview
router.get('/overview', async (req, res) => {
  try {
    const [sellersCount, buyersCount, productsCount, ordersStats] = await Promise.all([
      query(`SELECT COUNT(*)::int AS total,
                    COUNT(*) FILTER (WHERE verification_status = 'pending')::int AS pending,
                    COUNT(*) FILTER (WHERE verification_status = 'approved')::int AS approved
             FROM sellers`),
      query(`SELECT COUNT(*)::int AS total FROM users WHERE role = 'buyer'`),
      query(`SELECT COUNT(*)::int AS total FROM products WHERE availability_status != 'draft'`),
      query(`SELECT COUNT(*)::int AS total_orders,
                    COALESCE(SUM(total_amount) FILTER (WHERE status != 'Cancelled'), 0)::numeric(12,2) AS total_revenue
             FROM orders`),
    ]);

    res.json({
      stats: {
        totalSellers: sellersCount.rows[0].total,
        pendingSellers: sellersCount.rows[0].pending,
        approvedSellers: sellersCount.rows[0].approved,
        totalCustomers: buyersCount.rows[0].total,
        totalProducts: productsCount.rows[0].total,
        totalOrders: ordersStats.rows[0].total_orders,
        totalRevenue: Number(ordersStats.rows[0].total_revenue || 0),
      },
    });
  } catch (err) {
    console.error('Admin overview error:', err);
    res.status(500).json({ error: 'Failed to load admin overview.' });
  }
});

// GET /api/admin/sellers
router.get('/sellers', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT s.*, u.full_name, u.email, u.phone, u.is_active AS user_active,
              b.id AS brand_id, b.name AS brand_name, b.slug AS brand_slug, b.description AS brand_description,
              b.location AS brand_location, b.logo_url, b.is_active AS brand_active,
              COUNT(DISTINCT p.id)::int AS product_count,
              COALESCE(SUM(so.total_amount) FILTER (WHERE so.status != 'Cancelled'), 0)::numeric(10,2) AS total_revenue,
              (SELECT sv.notes FROM seller_verifications sv WHERE sv.seller_id = s.id ORDER BY sv.created_at DESC LIMIT 1) AS latest_verification_note
       FROM sellers s
       JOIN users u ON u.id = s.user_id
       LEFT JOIN brands b ON b.seller_id = s.id
       LEFT JOIN products p ON p.seller_id = s.id
       LEFT JOIN seller_orders so ON so.seller_id = s.id
       GROUP BY s.id, u.id, b.id
       ORDER BY CASE s.verification_status WHEN 'pending' THEN 0 WHEN 'approved' THEN 1 ELSE 2 END, s.created_at DESC`
    );
    res.json({ sellers: rows });
  } catch (err) {
    console.error('Admin sellers error:', err);
    res.status(500).json({ error: 'Failed to load sellers.' });
  }
});

// PUT /api/admin/sellers/:sellerId/verification
router.put('/sellers/:sellerId/verification', async (req, res) => {
  const { status, notes, fssaiLicenseNo, hygieneChecklist } = req.body;
  if (!['pending', 'approved', 'rejected', 'suspended'].includes(status)) {
    return res.status(400).json({ error: 'Invalid verification status.' });
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');
    const sellerRes = await client.query(
      `UPDATE sellers
       SET verification_status = $1,
           fssai_number = COALESCE($2, fssai_number),
           updated_at = NOW()
       WHERE id = $3
       RETURNING *`,
      [status, fssaiLicenseNo || null, req.params.sellerId]
    );
    if (sellerRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Seller not found.' });
    }

    await client.query(
      'UPDATE brands SET is_active = $1, updated_at = NOW() WHERE seller_id = $2',
      [status === 'approved', req.params.sellerId]
    );

    await client.query(
      `INSERT INTO seller_verifications (seller_id, admin_id, fssai_license_no, hygiene_checklist, notes, status, reviewed_at)
       VALUES ($1, $2, $3, $4, $5, $6, NOW())`,
      [
        req.params.sellerId,
        req.user.id,
        fssaiLicenseNo || sellerRes.rows[0].fssai_number || null,
        JSON.stringify(hygieneChecklist || { fssaiChecked: status === 'approved', homemadeKitchenVerified: status === 'approved' }),
        notes || `Status updated to ${status} by administrator.`,
        status,
      ]
    );

    await client.query('COMMIT');
    res.json({ seller: sellerRes.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Admin verification error:', err);
    res.status(500).json({ error: 'Failed to update seller verification.' });
  } finally {
    client.release();
  }
});

// GET /api/admin/products
router.get('/products', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT p.id, p.name, p.category, p.price, p.weight, p.available_quantity, p.availability_status,
              p.ingredients_confirmed, p.sales_count, p.created_at,
              b.name AS brand_name, u.full_name AS seller_name
       FROM products p
       JOIN brands b ON b.id = p.brand_id
       JOIN sellers s ON s.id = p.seller_id
       JOIN users u ON u.id = s.user_id
       ORDER BY p.created_at DESC`
    );
    res.json({ products: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

// PUT /api/admin/products/:id/status
router.put('/products/:id/status', async (req, res) => {
  const { availabilityStatus } = req.body;
  if (!['available', 'out_of_stock', 'draft'].includes(availabilityStatus)) {
    return res.status(400).json({ error: 'Invalid status.' });
  }
  try {
    const { rows } = await query(
      'UPDATE products SET availability_status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [availabilityStatus, req.params.id]
    );
    res.json({ product: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update product status.' });
  }
});

// GET /api/admin/orders
router.get('/orders', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT o.*, u.full_name AS customer_name, u.email AS customer_email,
              json_agg(
                jsonb_build_object('suborderNumber', so.suborder_number, 'brandName', b.name, 'status', so.status, 'totalAmount', so.total_amount)
              ) AS seller_orders
       FROM orders o
       JOIN users u ON u.id = o.buyer_id
       JOIN seller_orders so ON so.order_id = o.id
       JOIN brands b ON b.id = so.brand_id
       GROUP BY o.id, u.full_name, u.email
       ORDER BY o.created_at DESC`
    );
    res.json({ orders: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load orders.' });
  }
});

// GET /api/admin/customers
router.get('/customers', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.created_at,
              COUNT(DISTINCT o.id)::int AS order_count,
              COALESCE(SUM(o.total_amount) FILTER (WHERE o.status != 'Cancelled'), 0)::numeric(10,2) AS total_spent
       FROM users u
       LEFT JOIN orders o ON o.buyer_id = u.id
       WHERE u.role = 'buyer'
       GROUP BY u.id
       ORDER BY u.created_at DESC`
    );
    res.json({ customers: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load customers.' });
  }
});

// PUT /api/admin/users/:id/toggle
router.put('/users/:id/toggle', async (req, res) => {
  try {
    const { rows } = await query(
      'UPDATE users SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 AND role != $2 RETURNING id, is_active',
      [req.params.id, 'admin']
    );
    res.json({ user: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update user status.' });
  }
});

// GET /api/admin/discounts
router.get('/discounts', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT d.*, b.name AS brand_name, p.name AS product_name
       FROM discounts d
       JOIN brands b ON b.seller_id = d.seller_id
       LEFT JOIN products p ON p.id = d.product_id
       ORDER BY d.created_at DESC`
    );
    res.json({ discounts: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load discounts.' });
  }
});

// PUT /api/admin/discounts/:id/toggle
router.put('/discounts/:id/toggle', async (req, res) => {
  try {
    const { rows } = await query(
      'UPDATE discounts SET is_active = NOT is_active, updated_at = NOW() WHERE id = $1 RETURNING *',
      [req.params.id]
    );
    res.json({ discount: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to toggle discount.' });
  }
});

// GET /api/admin/reviews
router.get('/reviews', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT r.*, p.name AS product_name, b.name AS brand_name, u.full_name AS buyer_name
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       JOIN brands b ON b.id = p.brand_id
       JOIN users u ON u.id = r.buyer_id
       ORDER BY r.created_at DESC`
    );
    res.json({ reviews: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

// PUT /api/admin/reviews/:id/visibility
router.put('/reviews/:id/visibility', async (req, res) => {
  try {
    const { rows } = await query(
      'UPDATE reviews SET is_visible = NOT is_visible, updated_at = NOW() WHERE id = $1 RETURNING id, is_visible',
      [req.params.id]
    );
    res.json({ review: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to moderate review.' });
  }
});

module.exports = router;
