const express = require('express');
const { query, getClient } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadImageFile } = require('../config/cloudinary');
const { slugify, computeDiscountedPrice } = require('../utils/pricing');

const router = express.Router();
router.use(authenticate, requireRole('seller'));

const VALID_ORDER_STATUSES = [
  'Order Placed',
  'Confirmed',
  'Processing',
  'Shipped',
  'Out for Delivery',
  'Delivered',
  'Cancelled',
];

// GET /api/seller/dashboard
router.get('/dashboard', async (req, res) => {
  const sellerId = req.user.seller_id;
  try {
    const [prodStats, orderStats, bestSellers, recentOrders, productPerf, brandInfo] = await Promise.all([
      query(
        `SELECT COUNT(*)::int AS total_products,
                COUNT(*) FILTER (WHERE availability_status = 'available')::int AS active_products
         FROM products WHERE seller_id = $1`,
        [sellerId]
      ),
      query(
        `SELECT COUNT(*)::int AS total_orders,
                COUNT(*) FILTER (WHERE status IN ('Order Placed', 'Confirmed', 'Processing', 'Shipped', 'Out for Delivery'))::int AS pending_orders,
                COUNT(*) FILTER (WHERE status = 'Delivered')::int AS completed_orders,
                COALESCE(SUM(total_amount) FILTER (WHERE status != 'Cancelled'), 0)::numeric(10,2) AS total_revenue
         FROM seller_orders WHERE seller_id = $1`,
        [sellerId]
      ),
      query(
        `SELECT p.id, p.name, p.category, p.price, p.sales_count, p.available_quantity,
                (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image
         FROM products p
         WHERE p.seller_id = $1
         ORDER BY p.sales_count DESC, p.created_at DESC
         LIMIT 5`,
        [sellerId]
      ),
      query(
        `SELECT so.id, so.suborder_number, so.status, so.total_amount, so.created_at,
                o.order_number, o.shipping_name, o.payment_method,
                COALESCE(SUM(oi.quantity), 0)::int AS item_count
         FROM seller_orders so
         JOIN orders o ON o.id = so.order_id
         LEFT JOIN order_items oi ON oi.seller_order_id = so.id
         WHERE so.seller_id = $1
         GROUP BY so.id, o.order_number, o.shipping_name, o.payment_method
         ORDER BY so.created_at DESC
         LIMIT 6`,
        [sellerId]
      ),
      query(
        `SELECT p.id, p.name, p.sales_count, p.available_quantity,
                COALESCE(SUM(oi.line_total), 0)::numeric(10,2) AS revenue,
                ROUND(COALESCE(AVG(r.rating), 0), 1) AS avg_rating,
                COUNT(DISTINCT r.id)::int AS review_count
         FROM products p
         LEFT JOIN order_items oi ON oi.product_id = p.id
         LEFT JOIN reviews r ON r.product_id = p.id
         WHERE p.seller_id = $1
         GROUP BY p.id
         ORDER BY revenue DESC, p.sales_count DESC
         LIMIT 8`,
        [sellerId]
      ),
      query(
        `SELECT s.verification_status, s.fssai_number, b.name AS brand_name, b.slug AS brand_slug, b.logo_url
         FROM sellers s JOIN brands b ON b.seller_id = s.id WHERE s.id = $1`,
        [sellerId]
      ),
    ]);

    res.json({
      stats: {
        totalProducts: prodStats.rows[0].total_products,
        activeProducts: prodStats.rows[0].active_products,
        totalOrders: orderStats.rows[0].total_orders,
        pendingOrders: orderStats.rows[0].pending_orders,
        completedOrders: orderStats.rows[0].completed_orders,
        totalRevenue: Number(orderStats.rows[0].total_revenue || 0),
      },
      brand: brandInfo.rows[0],
      bestSellingPickles: bestSellers.rows,
      recentOrders: recentOrders.rows,
      productPerformance: productPerf.rows,
    });
  } catch (err) {
    console.error('Seller dashboard error:', err);
    res.status(500).json({ error: 'Failed to load seller dashboard.' });
  }
});

// GET /api/seller/brand
router.get('/brand', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT b.*, s.business_location, s.business_contact, s.fssai_number, s.verification_status
       FROM brands b
       JOIN sellers s ON s.id = b.seller_id
       WHERE s.id = $1`,
      [req.user.seller_id]
    );
    res.json({ brand: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load brand details.' });
  }
});

// PUT /api/seller/brand
router.put('/brand', imageUpload.single('logo'), async (req, res) => {
  const { name, description, sellerIntro, location, contactInfo, fssaiNumber } = req.body;
  const sellerId = req.user.seller_id;
  try {
    let logoUrl;
    if (req.file) {
      logoUrl = await uploadImageFile(req.file.path, 'pickle-marketplace/brands');
    }

    if (name && name.trim()) {
      const slug = slugify(name);
      const conflict = await query(
        'SELECT id FROM brands WHERE (LOWER(name) = LOWER($1) OR slug = $2) AND seller_id != $3',
        [name.trim(), slug, sellerId]
      );
      if (conflict.rows.length > 0) {
        return res.status(409).json({ error: 'Another seller already uses that brand name.' });
      }
      await query(
        `UPDATE brands
         SET name = $1, slug = $2, description = COALESCE($3, description),
             seller_intro = COALESCE($4, seller_intro), location = COALESCE($5, location),
             contact_info = COALESCE($6, contact_info), logo_url = COALESCE($7, logo_url),
             updated_at = NOW()
         WHERE seller_id = $8`,
        [name.trim(), slug, description, sellerIntro, location, contactInfo, logoUrl || null, sellerId]
      );
    } else {
      await query(
        `UPDATE brands
         SET description = COALESCE($1, description), seller_intro = COALESCE($2, seller_intro),
             location = COALESCE($3, location), contact_info = COALESCE($4, contact_info),
             logo_url = COALESCE($5, logo_url), updated_at = NOW()
         WHERE seller_id = $6`,
        [description, sellerIntro, location, contactInfo, logoUrl || null, sellerId]
      );
    }

    if (fssaiNumber !== undefined || location || contactInfo) {
      await query(
        `UPDATE sellers
         SET fssai_number = COALESCE($1, fssai_number),
             business_location = COALESCE($2, business_location),
             business_contact = COALESCE($3, business_contact),
             updated_at = NOW()
         WHERE id = $4`,
        [fssaiNumber || null, location || null, contactInfo || null, sellerId]
      );
    }

    const updated = await query(
      `SELECT b.*, s.business_location, s.business_contact, s.fssai_number, s.verification_status
       FROM brands b JOIN sellers s ON s.id = b.seller_id WHERE s.id = $1`,
      [sellerId]
    );
    res.json({ brand: updated.rows[0] });
  } catch (err) {
    console.error('Update brand error:', err);
    res.status(500).json({ error: 'Failed to update brand information.' });
  }
});

// GET /api/seller/products
router.get('/products', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT p.*,
              (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
              COUNT(DISTINCT pin.id)::int AS ingredient_count,
              COALESCE((
                SELECT MAX(d.discount_percentage)
                FROM discounts d
                WHERE d.is_active = TRUE
                  AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
              ), 0) AS discount_percentage
       FROM products p
       LEFT JOIN product_ingredients pin ON pin.product_id = p.id
       WHERE p.seller_id = $1
       GROUP BY p.id
       ORDER BY p.created_at DESC`,
      [req.user.seller_id]
    );
    const products = rows.map((p) => ({
      ...p,
      price: Number(p.price),
      discount_percentage: Number(p.discount_percentage || 0),
      discounted_price: computeDiscountedPrice(p.price, p.discount_percentage),
    }));
    res.json({ products });
  } catch (err) {
    console.error('Seller products error:', err);
    res.status(500).json({ error: 'Failed to fetch seller products.' });
  }
});

// GET /api/seller/products/:id
router.get('/products/:id', async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM products WHERE id = $1 AND seller_id = $2',
      [req.params.id, req.user.seller_id]
    );
    if (rows.length === 0) {
      return res.status(404).json({ error: 'Product not found for your store.' });
    }
    const [images, ingredients] = await Promise.all([
      query('SELECT * FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order ASC', [req.params.id]),
      query('SELECT * FROM product_ingredients WHERE product_id = $1 ORDER BY sort_order ASC, id ASC', [req.params.id]),
    ]);
    res.json({
      product: {
        ...rows[0],
        images: images.rows,
        ingredients: ingredients.rows,
      },
    });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product.' });
  }
});

// POST /api/seller/products
router.post('/products', imageUpload.array('images', 6), async (req, res) => {
  const sellerId = req.user.seller_id;
  const brandId = req.user.brand_id;
  const {
    name,
    description,
    category,
    price,
    weight,
    weightOptions,
    availableQuantity,
    spiceLevel,
    preparationDate,
    shelfLife,
    storageInstructions,
    availabilityStatus,
    discountPercentage,
    ingredients,
    ingredientsConfirmed,
  } = req.body;

  if (!name || !description || !category || price == null) {
    return res.status(400).json({ error: 'Product name, description, category, and price are required.' });
  }

  let parsedIngredients = [];
  if (ingredients) {
    try {
      parsedIngredients = typeof ingredients === 'string' ? JSON.parse(ingredients) : ingredients;
    } catch {
      return res.status(400).json({ error: 'Invalid ingredients payload.' });
    }
  }

  const confirmedFlag = ingredientsConfirmed === true || ingredientsConfirmed === 'true';
  if (availabilityStatus === 'available' && !confirmedFlag) {
    return res.status(400).json({
      error: 'Please review and confirm the ingredient list before publishing this pickle.',
    });
  }

  let parsedWeightOptions = [];
  if (weightOptions) {
    try {
      parsedWeightOptions = typeof weightOptions === 'string' ? JSON.parse(weightOptions) : weightOptions;
    } catch {
      parsedWeightOptions = [];
    }
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');
    const uniqueSlug = `${slugify(name)}-${Date.now().toString(36)}`;
    const statusToSave = confirmedFlag ? (availabilityStatus || 'available') : 'draft';

    const prodRes = await client.query(
      `INSERT INTO products (
        seller_id, brand_id, name, slug, description, category, price, weight,
        weight_options, available_quantity, spice_level, preparation_date, shelf_life,
        storage_instructions, availability_status, ingredients_confirmed
      )
      VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16)
      RETURNING *`,
      [
        sellerId,
        brandId,
        name.trim(),
        uniqueSlug,
        description.trim(),
        category,
        Number(price),
        weight || '250g',
        JSON.stringify(parsedWeightOptions),
        Number(availableQuantity || 0),
        spiceLevel || 'Medium',
        preparationDate || null,
        shelfLife || '6 Months',
        storageInstructions || 'Store in a cool, dry place. Always use a clean dry spoon.',
        statusToSave,
        confirmedFlag,
      ]
    );
    const product = prodRes.rows[0];

    if (req.files && req.files.length > 0) {
      for (let i = 0; i < req.files.length; i++) {
        const url = await uploadImageFile(req.files[i].path, 'pickle-marketplace/products');
        await client.query(
          `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
           VALUES ($1, $2, $3, $4)`,
          [product.id, url, i === 0, i]
        );
      }
    } else {
      await client.query(
        `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
         VALUES ($1, $2, TRUE, 0)`,
        [product.id, '/uploads/seed/pickle-mango.svg']
      );
    }

    for (let i = 0; i < parsedIngredients.length; i++) {
      const ing = parsedIngredients[i];
      if (!ing || !(ing.standardized_name || ing.original_input)) continue;
      let ingId = ing.ingredient_id || null;
      if (!ingId && ing.standardized_name) {
        const found = await client.query(
          'SELECT id FROM ingredients WHERE LOWER(standard_name) = LOWER($1) LIMIT 1',
          [ing.standardized_name.trim()]
        );
        if (found.rows.length > 0) ingId = found.rows[0].id;
      }
      await client.query(
        `INSERT INTO product_ingredients (
          product_id, ingredient_id, original_input, standardized_name,
          malayalam_name, category, is_uncertain, is_confirmed, sort_order
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [
          product.id,
          ingId,
          (ing.original_input || ing.standardized_name).trim(),
          (ing.standardized_name || ing.original_input).trim(),
          ing.malayalam_name || null,
          ing.category || 'Ingredient',
          Boolean(ing.is_uncertain),
          confirmedFlag,
          i,
        ]
      );
    }

    const pct = Number(discountPercentage || 0);
    if (pct > 0 && pct <= 90) {
      await client.query(
        `INSERT INTO discounts (seller_id, product_id, title, discount_percentage, is_active)
         VALUES ($1, $2, $3, $4, TRUE)`,
        [sellerId, product.id, `${pct}% Off on ${product.name}`, pct]
      );
    }

    await client.query('COMMIT');
    res.status(201).json({ product });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Create product error:', err);
    res.status(500).json({ error: 'Failed to create product.' });
  } finally {
    client.release();
  }
});

// PUT /api/seller/products/:id
router.put('/products/:id', imageUpload.array('images', 6), async (req, res) => {
  const sellerId = req.user.seller_id;
  const productId = Number(req.params.id);
  const {
    name,
    description,
    category,
    price,
    weight,
    weightOptions,
    availableQuantity,
    spiceLevel,
    preparationDate,
    shelfLife,
    storageInstructions,
    availabilityStatus,
    ingredients,
    ingredientsConfirmed,
    removeImageIds,
  } = req.body;

  const client = await getClient();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT * FROM products WHERE id = $1 AND seller_id = $2', [
      productId,
      sellerId,
    ]);
    if (existing.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Product not found in your store.' });
    }
    const curr = existing.rows[0];
    const confirmedFlag =
      ingredientsConfirmed !== undefined
        ? ingredientsConfirmed === true || ingredientsConfirmed === 'true'
        : curr.ingredients_confirmed;

    if (availabilityStatus === 'available' && !confirmedFlag) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        error: 'Ingredients must be confirmed by you before publishing this product.',
      });
    }

    let parsedWeightOptions = curr.weight_options;
    if (weightOptions !== undefined) {
      parsedWeightOptions = typeof weightOptions === 'string' ? JSON.parse(weightOptions) : weightOptions;
    }

    await client.query(
      `UPDATE products
       SET name = COALESCE($1, name),
           description = COALESCE($2, description),
           category = COALESCE($3, category),
           price = COALESCE($4, price),
           weight = COALESCE($5, weight),
           weight_options = $6,
           available_quantity = COALESCE($7, available_quantity),
           spice_level = COALESCE($8, spice_level),
           preparation_date = COALESCE($9, preparation_date),
           shelf_life = COALESCE($10, shelf_life),
           storage_instructions = COALESCE($11, storage_instructions),
           availability_status = COALESCE($12, availability_status),
           ingredients_confirmed = $13,
           updated_at = NOW()
       WHERE id = $14 AND seller_id = $15`,
      [
        name ? name.trim() : null,
        description ? description.trim() : null,
        category || null,
        price != null ? Number(price) : null,
        weight || null,
        JSON.stringify(parsedWeightOptions || []),
        availableQuantity != null ? Number(availableQuantity) : null,
        spiceLevel || null,
        preparationDate || null,
        shelfLife || null,
        storageInstructions || null,
        availabilityStatus || null,
        confirmedFlag,
        productId,
        sellerId,
      ]
    );

    if (removeImageIds) {
      const ids = typeof removeImageIds === 'string' ? JSON.parse(removeImageIds) : removeImageIds;
      if (Array.isArray(ids) && ids.length > 0) {
        await client.query('DELETE FROM product_images WHERE product_id = $1 AND id = ANY($2::int[])', [
          productId,
          ids,
        ]);
      }
    }

    if (req.files && req.files.length > 0) {
      const existingImgs = await client.query('SELECT COUNT(*)::int AS cnt FROM product_images WHERE product_id = $1', [
        productId,
      ]);
      const baseSort = existingImgs.rows[0].cnt;
      for (let i = 0; i < req.files.length; i++) {
        const url = await uploadImageFile(req.files[i].path, 'pickle-marketplace/products');
        await client.query(
          `INSERT INTO product_images (product_id, image_url, is_primary, sort_order)
           VALUES ($1, $2, $3, $4)`,
          [productId, url, baseSort === 0 && i === 0, baseSort + i]
        );
      }
    }

    if (ingredients !== undefined) {
      const parsedIngredients = typeof ingredients === 'string' ? JSON.parse(ingredients) : ingredients;
      await client.query('DELETE FROM product_ingredients WHERE product_id = $1', [productId]);
      for (let i = 0; i < parsedIngredients.length; i++) {
        const ing = parsedIngredients[i];
        if (!ing || !(ing.standardized_name || ing.original_input)) continue;
        let ingId = ing.ingredient_id || null;
        if (!ingId && ing.standardized_name) {
          const found = await client.query(
            'SELECT id FROM ingredients WHERE LOWER(standard_name) = LOWER($1) LIMIT 1',
            [ing.standardized_name.trim()]
          );
          if (found.rows.length > 0) ingId = found.rows[0].id;
        }
        await client.query(
          `INSERT INTO product_ingredients (
            product_id, ingredient_id, original_input, standardized_name,
            malayalam_name, category, is_uncertain, is_confirmed, sort_order
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
          [
            productId,
            ingId,
            (ing.original_input || ing.standardized_name).trim(),
            (ing.standardized_name || ing.original_input).trim(),
            ing.malayalam_name || null,
            ing.category || 'Ingredient',
            Boolean(ing.is_uncertain),
            confirmedFlag,
            i,
          ]
        );
      }
    }

    await client.query('COMMIT');
    const updated = await query('SELECT * FROM products WHERE id = $1', [productId]);
    res.json({ product: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update product error:', err);
    res.status(500).json({ error: 'Failed to update product.' });
  } finally {
    client.release();
  }
});

// DELETE /api/seller/products/:id
router.delete('/products/:id', async (req, res) => {
  try {
    const result = await query('DELETE FROM products WHERE id = $1 AND seller_id = $2 RETURNING id', [
      req.params.id,
      req.user.seller_id,
    ]);
    if (result.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found in your store.' });
    }
    res.json({ message: 'Product removed.' });
  } catch (err) {
    res.status(500).json({ error: 'Cannot delete product (it may be linked to past orders). Set status to Out of Stock instead.' });
  }
});

// GET /api/seller/orders
router.get('/orders', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT so.*, o.order_number, o.shipping_name, o.shipping_phone, o.shipping_address,
              o.payment_method, o.payment_status,
              json_agg(
                json_build_object(
                  'id', oi.id,
                  'product_id', oi.product_id,
                  'product_name', oi.product_name,
                  'weight', oi.weight,
                  'quantity', oi.quantity,
                  'unit_price', oi.unit_price,
                  'discounted_unit_price', oi.discounted_unit_price,
                  'line_total', oi.line_total
                )
              ) AS items
       FROM seller_orders so
       JOIN orders o ON o.id = so.order_id
       JOIN order_items oi ON oi.seller_order_id = so.id
       WHERE so.seller_id = $1
       GROUP BY so.id, o.id
       ORDER BY so.created_at DESC`,
      [req.user.seller_id]
    );
    res.json({ orders: rows });
  } catch (err) {
    console.error('Seller orders error:', err);
    res.status(500).json({ error: 'Failed to fetch orders.' });
  }
});

// PUT /api/seller/orders/:suborderId/status
router.put('/orders/:suborderId/status', async (req, res) => {
  const { status, trackingNote } = req.body;
  if (!VALID_ORDER_STATUSES.includes(status)) {
    return res.status(400).json({ error: 'Invalid order status.' });
  }
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const updated = await client.query(
      `UPDATE seller_orders
       SET status = $1, tracking_note = COALESCE($2, tracking_note), updated_at = NOW()
       WHERE id = $3 AND seller_id = $4
       RETURNING *`,
      [status, trackingNote || null, req.params.suborderId, req.user.seller_id]
    );
    if (updated.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found for your store.' });
    }
    const orderId = updated.rows[0].order_id;
    const siblingStatuses = await client.query(
      'SELECT status FROM seller_orders WHERE order_id = $1',
      [orderId]
    );
    const statuses = siblingStatuses.rows.map((r) => r.status);
    let parentStatus = statuses[0];
    if (statuses.every((s) => s === 'Delivered')) parentStatus = 'Delivered';
    else if (statuses.every((s) => s === 'Cancelled')) parentStatus = 'Cancelled';
    else if (statuses.some((s) => s === 'Out for Delivery')) parentStatus = 'Out for Delivery';
    else if (statuses.some((s) => s === 'Shipped')) parentStatus = 'Shipped';
    else if (statuses.some((s) => s === 'Processing')) parentStatus = 'Processing';
    else if (statuses.some((s) => s === 'Confirmed')) parentStatus = 'Confirmed';

    await client.query('UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2', [
      parentStatus,
      orderId,
    ]);
    await client.query('COMMIT');
    res.json({ order: updated.rows[0] });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Update seller order status error:', err);
    res.status(500).json({ error: 'Failed to update order status.' });
  } finally {
    client.release();
  }
});

// Seller Discounts CRUD
router.get('/discounts', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT d.*, p.name AS product_name
       FROM discounts d
       LEFT JOIN products p ON p.id = d.product_id
       WHERE d.seller_id = $1
       ORDER BY d.created_at DESC`,
      [req.user.seller_id]
    );
    res.json({ discounts: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch discounts.' });
  }
});

router.post('/discounts', async (req, res) => {
  const { productId, title, discountPercentage, startsAt, endsAt } = req.body;
  const pct = Number(discountPercentage);
  if (!title || !pct || pct <= 0 || pct > 90) {
    return res.status(400).json({ error: 'Title and valid discount percentage (1-90) are required.' });
  }
  try {
    if (productId) {
      const own = await query('SELECT id FROM products WHERE id = $1 AND seller_id = $2', [
        productId,
        req.user.seller_id,
      ]);
      if (own.rows.length === 0) {
        return res.status(403).json({ error: 'You can only discount your own products.' });
      }
    }
    const { rows } = await query(
      `INSERT INTO discounts (seller_id, product_id, title, discount_percentage, starts_at, ends_at, is_active)
       VALUES ($1, $2, $3, $4, $5, $6, TRUE)
       RETURNING *`,
      [req.user.seller_id, productId || null, title.trim(), pct, startsAt || null, endsAt || null]
    );
    res.status(201).json({ discount: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to create discount.' });
  }
});

router.put('/discounts/:id', async (req, res) => {
  const { isActive, discountPercentage, title, endsAt } = req.body;
  try {
    const { rows } = await query(
      `UPDATE discounts
       SET is_active = COALESCE($1, is_active),
           discount_percentage = COALESCE($2, discount_percentage),
           title = COALESCE($3, title),
           ends_at = COALESCE($4, ends_at),
           updated_at = NOW()
       WHERE id = $5 AND seller_id = $6
       RETURNING *`,
      [isActive, discountPercentage || null, title || null, endsAt || null, req.params.id, req.user.seller_id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Discount not found.' });
    res.json({ discount: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to update discount.' });
  }
});

router.delete('/discounts/:id', async (req, res) => {
  try {
    const { rows } = await query('DELETE FROM discounts WHERE id = $1 AND seller_id = $2 RETURNING id', [
      req.params.id,
      req.user.seller_id,
    ]);
    if (rows.length === 0) return res.status(404).json({ error: 'Discount not found.' });
    res.json({ message: 'Discount deleted.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete discount.' });
  }
});

// Seller Reviews & Replies
router.get('/reviews', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT r.*, p.name AS product_name, u.full_name AS buyer_name
       FROM reviews r
       JOIN products p ON p.id = r.product_id
       JOIN users u ON u.id = r.buyer_id
       WHERE p.seller_id = $1
       ORDER BY r.created_at DESC`,
      [req.user.seller_id]
    );
    res.json({ reviews: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to load reviews.' });
  }
});

router.post('/reviews/:reviewId/reply', async (req, res) => {
  const { reply } = req.body;
  if (!reply || !reply.trim()) {
    return res.status(400).json({ error: 'Reply text is required.' });
  }
  try {
    const { rows } = await query(
      `UPDATE reviews r
       SET seller_reply = $1, updated_at = NOW()
       FROM products p
       WHERE r.id = $2 AND r.product_id = p.id AND p.seller_id = $3
       RETURNING r.*`,
      [reply.trim(), req.params.reviewId, req.user.seller_id]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Review not found for your store.' });
    res.json({ review: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save reply.' });
  }
});

module.exports = router;
