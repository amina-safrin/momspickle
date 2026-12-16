const express = require('express');
const { query } = require('../config/db');
const { computeDiscountedPrice } = require('../utils/pricing');

const router = express.Router();

// GET /api/brands - Public approved & active seller brands
router.get('/', async (req, res) => {
  try {
    const { search } = req.query;
    const params = [];
    let searchSql = '';
    if (search && search.trim()) {
      params.push(`%${search.trim()}%`);
      searchSql = `AND (b.name ILIKE $1 OR b.location ILIKE $1 OR b.description ILIKE $1)`;
    }

    const { rows } = await query(
      `SELECT b.id, b.name, b.slug, b.description, b.seller_intro, b.location, b.logo_url, b.contact_info,
              u.full_name AS owner_name,
              s.fssai_number,
              COUNT(DISTINCT p.id) FILTER (WHERE p.availability_status != 'draft') AS product_count,
              ROUND(COALESCE(AVG(r.rating) FILTER (WHERE r.is_visible = TRUE), 0), 1) AS avg_rating,
              COUNT(DISTINCT r.id) FILTER (WHERE r.is_visible = TRUE) AS review_count
       FROM brands b
       JOIN sellers s ON s.id = b.seller_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN products p ON p.brand_id = b.id
       LEFT JOIN reviews r ON r.product_id = p.id
       WHERE b.is_active = TRUE
         AND s.verification_status = 'approved'
         AND u.is_active = TRUE
         ${searchSql}
       GROUP BY b.id, u.full_name, s.fssai_number
       ORDER BY product_count DESC, b.created_at DESC`,
      params
    );
    res.json({ brands: rows });
  } catch (err) {
    console.error('Fetch brands error:', err);
    res.status(500).json({ error: 'Failed to fetch brands.' });
  }
});

// GET /api/brands/:slug - Dedicated brand store with only this seller's products
router.get('/:slug', async (req, res) => {
  try {
    const { slug } = req.params;
    const brandRes = await query(
      `SELECT b.id, b.seller_id, b.name, b.slug, b.description, b.seller_intro, b.location,
              b.logo_url, b.contact_info, b.created_at,
              u.full_name AS owner_name,
              s.fssai_number, s.verification_status,
              ROUND(COALESCE(AVG(r.rating) FILTER (WHERE r.is_visible = TRUE), 0), 1) AS avg_rating,
              COUNT(DISTINCT r.id) FILTER (WHERE r.is_visible = TRUE) AS review_count
       FROM brands b
       JOIN sellers s ON s.id = b.seller_id
       JOIN users u ON u.id = s.user_id
       LEFT JOIN products p ON p.brand_id = b.id
       LEFT JOIN reviews r ON r.product_id = p.id
       WHERE b.slug = $1
         AND b.is_active = TRUE
         AND s.verification_status = 'approved'
       GROUP BY b.id, u.full_name, s.fssai_number, s.verification_status`,
      [slug]
    );

    if (brandRes.rows.length === 0) {
      return res.status(404).json({ error: 'Brand store not found or currently unavailable.' });
    }
    const brand = brandRes.rows[0];

    const productsRes = await query(
      `SELECT p.*,
              (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
              COALESCE((
                SELECT MAX(d.discount_percentage)
                FROM discounts d
                WHERE d.is_active = TRUE
                  AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
                  AND (d.starts_at IS NULL OR d.starts_at <= NOW())
                  AND (d.ends_at IS NULL OR d.ends_at >= NOW())
              ), 0) AS discount_percentage,
              ROUND(COALESCE(AVG(r.rating) FILTER (WHERE r.is_visible = TRUE), 0), 1) AS avg_rating,
              COUNT(DISTINCT r.id) FILTER (WHERE r.is_visible = TRUE) AS review_count
       FROM products p
       LEFT JOIN reviews r ON r.product_id = p.id
       WHERE p.brand_id = $1 AND p.availability_status != 'draft'
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [brand.id]
    );

    const products = productsRes.rows.map((p) => {
      const pct = Number(p.discount_percentage || 0);
      return {
        ...p,
        brand_name: brand.name,
        brand_slug: brand.slug,
        discount_percentage: pct,
        discounted_price: computeDiscountedPrice(p.price, pct),
      };
    });

    const reviewsRes = await query(
      `SELECT r.id, r.rating, r.comment, r.seller_reply, r.created_at,
              u.full_name AS buyer_name, p.name AS product_name, p.id AS product_id
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       JOIN users u ON u.id = r.buyer_id
       WHERE p.brand_id = $1 AND r.is_visible = TRUE
       ORDER BY r.created_at DESC
       LIMIT 20`,
      [brand.id]
    );

    res.json({ brand, products, reviews: reviewsRes.rows });
  } catch (err) {
    console.error('Fetch brand store error:', err);
    res.status(500).json({ error: 'Failed to load brand store.' });
  }
});

module.exports = router;
