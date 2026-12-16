const express = require('express');
const { query } = require('../config/db');
const { computeDiscountedPrice } = require('../utils/pricing');

const router = express.Router();

const BASE_PRODUCT_SELECT = `
  SELECT p.*,
         b.name AS brand_name, b.slug AS brand_slug, b.logo_url AS brand_logo, b.location AS brand_location,
         (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
         COALESCE((
           SELECT MAX(d.discount_percentage)
           FROM discounts d
           WHERE d.is_active = TRUE
             AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
             AND (d.starts_at IS NULL OR d.starts_at <= NOW())
             AND (d.ends_at IS NULL OR d.ends_at >= NOW())
         ), 0) AS discount_percentage,
         (
           SELECT d.ends_at
           FROM discounts d
           WHERE d.is_active = TRUE
             AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
             AND (d.starts_at IS NULL OR d.starts_at <= NOW())
             AND (d.ends_at IS NULL OR d.ends_at >= NOW())
           ORDER BY d.discount_percentage DESC
           LIMIT 1
         ) AS discount_ends_at,
         (
           SELECT d.title
           FROM discounts d
           WHERE d.is_active = TRUE
             AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
             AND (d.starts_at IS NULL OR d.starts_at <= NOW())
             AND (d.ends_at IS NULL OR d.ends_at >= NOW())
           ORDER BY d.discount_percentage DESC
           LIMIT 1
         ) AS discount_title,
         ROUND(COALESCE(AVG(r.rating) FILTER (WHERE r.is_visible = TRUE), 0), 1) AS avg_rating,
         COUNT(DISTINCT r.id) FILTER (WHERE r.is_visible = TRUE) AS review_count
  FROM products p
  JOIN brands b ON b.id = p.brand_id
  JOIN sellers s ON s.id = p.seller_id
  JOIN users u ON u.id = s.user_id
  LEFT JOIN reviews r ON r.product_id = p.id
  WHERE p.availability_status != 'draft'
    AND b.is_active = TRUE
    AND s.verification_status = 'approved'
    AND u.is_active = TRUE
`;

function enrichProduct(row) {
  const pct = Number(row.discount_percentage || 0);
  return {
    ...row,
    price: Number(row.price),
    discount_percentage: pct,
    discounted_price: computeDiscountedPrice(row.price, pct),
    avg_rating: Number(row.avg_rating || 0),
    review_count: Number(row.review_count || 0),
  };
}

// GET /api/products/highlights
router.get('/highlights', async (req, res) => {
  try {
    const [bestsellersRes, newestRes, offersRes] = await Promise.all([
      query(`${BASE_PRODUCT_SELECT} GROUP BY p.id, b.id ORDER BY p.sales_count DESC, avg_rating DESC LIMIT 8`),
      query(`${BASE_PRODUCT_SELECT} GROUP BY p.id, b.id ORDER BY p.created_at DESC LIMIT 8`),
      query(`
        SELECT * FROM (${BASE_PRODUCT_SELECT} GROUP BY p.id, b.id) sub
        WHERE sub.discount_percentage > 0
        ORDER BY sub.discount_percentage DESC, sub.created_at DESC
        LIMIT 8
      `),
    ]);

    res.json({
      bestSellers: bestsellersRes.rows.map(enrichProduct),
      newlyAdded: newestRes.rows.map(enrichProduct),
      specialOffers: offersRes.rows.map(enrichProduct),
    });
  } catch (err) {
    console.error('Product highlights error:', err);
    res.status(500).json({ error: 'Failed to load marketplace highlights.' });
  }
});

// GET /api/products/ingredients/kb - Standardized ingredient knowledge base list
router.get('/ingredients/kb', async (req, res) => {
  try {
    const { q } = req.query;
    const params = [];
    let filterSql = '';
    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      filterSql = `WHERE i.standard_name ILIKE $1 OR i.malayalam_name ILIKE $1 OR ia.alias_name ILIKE $1`;
    }
    const { rows } = await query(
      `SELECT i.id, i.standard_name, i.malayalam_name, i.category,
              COALESCE(ARRAY_AGG(ia.alias_name) FILTER (WHERE ia.alias_name IS NOT NULL), '{}') AS aliases
       FROM ingredients i
       LEFT JOIN ingredient_aliases ia ON ia.ingredient_id = i.id
       ${filterSql}
       GROUP BY i.id
       ORDER BY i.standard_name ASC
       LIMIT 100`,
      params
    );
    res.json({ ingredients: rows });
  } catch (err) {
    console.error('KB fetch error:', err);
    res.status(500).json({ error: 'Failed to fetch ingredient knowledge base.' });
  }
});

// GET /api/products
router.get('/', async (req, res) => {
  try {
    const { q, category, brandSlug, spiceLevel, discountedOnly, sort = 'newest', limit = 40, offset = 0 } = req.query;
    const conditions = [];
    const params = [];

    if (q && q.trim()) {
      params.push(`%${q.trim()}%`);
      const idx = params.length;
      conditions.push(`(
        p.name ILIKE $${idx}
        OR p.description ILIKE $${idx}
        OR p.category ILIKE $${idx}
        OR b.name ILIKE $${idx}
        OR EXISTS (
          SELECT 1 FROM product_ingredients pi
          WHERE pi.product_id = p.id AND pi.is_confirmed = TRUE
            AND (pi.standardized_name ILIKE $${idx} OR pi.original_input ILIKE $${idx} OR pi.malayalam_name ILIKE $${idx})
        )
      )`);
    }
    if (category && category !== 'All') {
      params.push(category);
      conditions.push(`p.category = $${params.length}`);
    }
    if (brandSlug) {
      params.push(brandSlug);
      conditions.push(`b.slug = $${params.length}`);
    }
    if (spiceLevel && spiceLevel !== 'All') {
      params.push(spiceLevel);
      conditions.push(`p.spice_level = $${params.length}`);
    }

    const extraWhere = conditions.length > 0 ? `AND ${conditions.join(' AND ')}` : '';
    let orderBy = 'sub.created_at DESC';
    if (sort === 'bestselling') orderBy = 'sub.sales_count DESC, sub.avg_rating DESC';
    else if (sort === 'price_asc') orderBy = 'sub.price ASC';
    else if (sort === 'price_desc') orderBy = 'sub.price DESC';
    else if (sort === 'rating') orderBy = 'sub.avg_rating DESC, sub.review_count DESC';

    const outerFilter = discountedOnly === 'true' ? 'WHERE sub.discount_percentage > 0' : '';
    params.push(Math.min(Number(limit) || 40, 100));
    const limitIdx = params.length;
    params.push(Number(offset) || 0);
    const offsetIdx = params.length;

    const sql = `
      SELECT * FROM (
        ${BASE_PRODUCT_SELECT}
        ${extraWhere}
        GROUP BY p.id, b.id
      ) sub
      ${outerFilter}
      ORDER BY ${orderBy}
      LIMIT $${limitIdx} OFFSET $${offsetIdx}
    `;

    const { rows } = await query(sql, params);
    res.json({ products: rows.map(enrichProduct) });
  } catch (err) {
    console.error('List products error:', err);
    res.status(500).json({ error: 'Failed to load products.' });
  }
});

// GET /api/products/:id
router.get('/:id', async (req, res) => {
  try {
    const productId = Number(req.params.id);
    if (!Number.isInteger(productId)) {
      return res.status(400).json({ error: 'Invalid product ID.' });
    }

    const productRes = await query(
      `${BASE_PRODUCT_SELECT} AND p.id = $1 GROUP BY p.id, b.id`,
      [productId]
    );
    if (productRes.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const product = enrichProduct(productRes.rows[0]);

    const [imagesRes, ingredientsRes, reviewsRes] = await Promise.all([
      query(
        'SELECT id, image_url, is_primary, sort_order FROM product_images WHERE product_id = $1 ORDER BY is_primary DESC, sort_order ASC',
        [productId]
      ),
      query(
        `SELECT id, ingredient_id, original_input, standardized_name, malayalam_name, category, is_uncertain, is_confirmed
         FROM product_ingredients
         WHERE product_id = $1 AND is_confirmed = TRUE
         ORDER BY sort_order ASC, id ASC`,
        [productId]
      ),
      query(
        `SELECT r.id, r.rating, r.comment, r.seller_reply, r.created_at, u.full_name AS buyer_name
         FROM reviews r
         JOIN users u ON u.id = r.buyer_id
         WHERE r.product_id = $1 AND r.is_visible = TRUE
         ORDER BY r.created_at DESC`,
        [productId]
      ),
    ]);

    res.json({
      product: {
        ...product,
        images: imagesRes.rows,
        ingredients: product.ingredients_confirmed ? ingredientsRes.rows : [],
        reviews: reviewsRes.rows,
      },
    });
  } catch (err) {
    console.error('Product details error:', err);
    res.status(500).json({ error: 'Failed to load product details.' });
  }
});

module.exports = router;
