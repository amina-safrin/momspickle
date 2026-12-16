const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();

// POST /api/reviews - Buyer posts or updates a product review
router.post('/', authenticate, async (req, res) => {
  const { productId, rating, comment } = req.body;
  const numericRating = Number(rating);
  if (!productId || !numericRating || numericRating < 1 || numericRating > 5 || !comment || !comment.trim()) {
    return res.status(400).json({ error: 'Product ID, rating (1-5), and comment are required.' });
  }
  try {
    const orderCheck = await query(
      `SELECT o.id FROM orders o
       JOIN order_items oi ON oi.order_id = o.id
       WHERE o.buyer_id = $1 AND oi.product_id = $2 AND o.status != 'Cancelled'
       LIMIT 1`,
      [req.user.id, productId]
    );
    const orderId = orderCheck.rows.length > 0 ? orderCheck.rows[0].id : null;

    const { rows } = await query(
      `INSERT INTO reviews (product_id, buyer_id, order_id, rating, comment)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (product_id, buyer_id)
       DO UPDATE SET rating = EXCLUDED.rating, comment = EXCLUDED.comment, updated_at = NOW()
       RETURNING *`,
      [productId, req.user.id, orderId, numericRating, comment.trim()]
    );
    res.status(201).json({ review: rows[0] });
  } catch (err) {
    console.error('Post review error:', err);
    res.status(500).json({ error: 'Failed to submit review.' });
  }
});

module.exports = router;
