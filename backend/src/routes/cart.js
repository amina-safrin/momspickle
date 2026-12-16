const express = require('express');
const { query } = require('../config/db');
const { authenticate, requireRole } = require('../middleware/auth');
const { getWeightPrice, computeDiscountedPrice, calculateDeliveryCharge } = require('../utils/pricing');

const router = express.Router();
router.use(authenticate, requireRole('buyer', 'seller', 'admin'));

async function getOrCreateCart(userId) {
  const existing = await query('SELECT id FROM carts WHERE user_id = $1', [userId]);
  if (existing.rows.length > 0) return existing.rows[0].id;
  const created = await query('INSERT INTO carts (user_id) VALUES ($1) RETURNING id', [userId]);
  return created.rows[0].id;
}

async function buildCartResponse(cartId) {
  const { rows } = await query(
    `SELECT ci.id AS cart_item_id, ci.product_id, ci.weight, ci.quantity,
            p.name, p.price, p.weight AS base_weight, p.weight_options, p.available_quantity,
            p.availability_status, p.seller_id, p.brand_id,
            b.name AS brand_name, b.slug AS brand_slug,
            (SELECT image_url FROM product_images pi WHERE pi.product_id = p.id ORDER BY pi.is_primary DESC, pi.sort_order ASC LIMIT 1) AS primary_image,
            COALESCE((
              SELECT MAX(d.discount_percentage)
              FROM discounts d
              WHERE d.is_active = TRUE
                AND (d.product_id = p.id OR (d.product_id IS NULL AND d.seller_id = p.seller_id))
                AND (d.starts_at IS NULL OR d.starts_at <= NOW())
                AND (d.ends_at IS NULL OR d.ends_at >= NOW())
            ), 0) AS discount_percentage
     FROM cart_items ci
     JOIN products p ON p.id = ci.product_id
     JOIN brands b ON b.id = p.brand_id
     WHERE ci.cart_id = $1
     ORDER BY b.name ASC, ci.created_at ASC`,
    [cartId]
  );

  let subtotal = 0;
  let discountTotal = 0;
  const items = rows.map((row) => {
    const unitPrice = getWeightPrice(row, row.weight);
    const pct = Number(row.discount_percentage || 0);
    const discountedUnitPrice = computeDiscountedPrice(unitPrice, pct);
    const lineOriginal = Number((unitPrice * row.quantity).toFixed(2));
    const lineTotal = Number((discountedUnitPrice * row.quantity).toFixed(2));
    subtotal += lineOriginal;
    discountTotal += lineOriginal - lineTotal;

    return {
      cartItemId: row.cart_item_id,
      productId: row.product_id,
      name: row.name,
      weight: row.weight,
      quantity: row.quantity,
      availableQuantity: row.available_quantity,
      availabilityStatus: row.availability_status,
      sellerId: row.seller_id,
      brandId: row.brand_id,
      brandName: row.brand_name,
      brandSlug: row.brand_slug,
      primaryImage: row.primary_image,
      unitPrice,
      discountPercentage: pct,
      discountedUnitPrice,
      lineTotal,
    };
  });

  const netSubtotal = Number((subtotal - discountTotal).toFixed(2));
  const deliveryCharge = calculateDeliveryCharge(netSubtotal);
  const totalAmount = Number((netSubtotal + deliveryCharge).toFixed(2));

  return {
    items,
    summary: {
      itemCount: items.reduce((acc, it) => acc + it.quantity, 0),
      subtotal: Number(subtotal.toFixed(2)),
      discountTotal: Number(discountTotal.toFixed(2)),
      deliveryCharge,
      totalAmount,
      freeDeliveryThreshold: 600,
    },
  };
}

// GET /api/cart
router.get('/', async (req, res) => {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    const cart = await buildCartResponse(cartId);
    res.json(cart);
  } catch (err) {
    console.error('Get cart error:', err);
    res.status(500).json({ error: 'Failed to load shopping cart.' });
  }
});

// POST /api/cart/items
router.post('/items', async (req, res) => {
  const { productId, weight, quantity = 1 } = req.body;
  const qty = Math.max(1, Number(quantity) || 1);
  if (!productId) {
    return res.status(400).json({ error: 'Product ID is required.' });
  }
  try {
    const prodRes = await query(
      `SELECT p.*, s.verification_status
       FROM products p JOIN sellers s ON s.id = p.seller_id
       WHERE p.id = $1`,
      [productId]
    );
    if (prodRes.rows.length === 0) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    const product = prodRes.rows[0];
    if (product.availability_status !== 'available' || product.verification_status !== 'approved') {
      return res.status(400).json({ error: 'This product is currently unavailable.' });
    }
    if (product.available_quantity < qty) {
      return res.status(400).json({ error: `Only ${product.available_quantity} jars left in stock.` });
    }

    const chosenWeight = weight || product.weight || '250g';
    const cartId = await getOrCreateCart(req.user.id);
    await query(
      `INSERT INTO cart_items (cart_id, product_id, weight, quantity)
       VALUES ($1, $2, $3, $4)
       ON CONFLICT (cart_id, product_id, weight)
       DO UPDATE SET quantity = LEAST(cart_items.quantity + EXCLUDED.quantity, $5), updated_at = NOW()`,
      [cartId, productId, chosenWeight, qty, product.available_quantity]
    );

    const cart = await buildCartResponse(cartId);
    res.status(201).json(cart);
  } catch (err) {
    console.error('Add to cart error:', err);
    res.status(500).json({ error: 'Failed to add item to cart.' });
  }
});

// PUT /api/cart/items/:cartItemId
router.put('/items/:cartItemId', async (req, res) => {
  const qty = Number(req.body.quantity);
  if (!Number.isInteger(qty) || qty < 1) {
    return res.status(400).json({ error: 'Quantity must be at least 1.' });
  }
  try {
    const cartId = await getOrCreateCart(req.user.id);
    const check = await query(
      `SELECT ci.id, p.available_quantity
       FROM cart_items ci
       JOIN products p ON p.id = ci.product_id
       WHERE ci.id = $1 AND ci.cart_id = $2`,
      [req.params.cartItemId, cartId]
    );
    if (check.rows.length === 0) {
      return res.status(404).json({ error: 'Cart item not found.' });
    }
    const maxQty = check.rows[0].available_quantity;
    if (qty > maxQty) {
      return res.status(400).json({ error: `Only ${maxQty} jars available in stock.` });
    }
    await query('UPDATE cart_items SET quantity = $1, updated_at = NOW() WHERE id = $2', [
      qty,
      req.params.cartItemId,
    ]);
    const cart = await buildCartResponse(cartId);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: 'Failed to update cart quantity.' });
  }
});

// DELETE /api/cart/items/:cartItemId
router.delete('/items/:cartItemId', async (req, res) => {
  try {
    const cartId = await getOrCreateCart(req.user.id);
    await query('DELETE FROM cart_items WHERE id = $1 AND cart_id = $2', [req.params.cartItemId, cartId]);
    const cart = await buildCartResponse(cartId);
    res.json(cart);
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove item from cart.' });
  }
});

module.exports = router;
module.exports.buildCartResponse = buildCartResponse;
module.exports.getOrCreateCart = getOrCreateCart;
