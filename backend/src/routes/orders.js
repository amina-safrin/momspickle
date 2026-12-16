const express = require('express');
const crypto = require('crypto');
const { query, getClient } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const { getWeightPrice, computeDiscountedPrice, calculateDeliveryCharge } = require('../utils/pricing');

const router = express.Router();
router.use(authenticate);

// GET /api/orders - Customer's order history with seller-specific suborders
router.get('/', async (req, res) => {
  try {
    const { rows } = await query(
      `SELECT o.*,
              json_agg(
                DISTINCT jsonb_build_object(
                  'id', so.id,
                  'suborderNumber', so.suborder_number,
                  'sellerId', so.seller_id,
                  'brandId', so.brand_id,
                  'brandName', b.name,
                  'brandSlug', b.slug,
                  'status', so.status,
                  'trackingNote', so.tracking_note,
                  'totalAmount', so.total_amount
                )
              ) AS seller_orders,
              json_agg(
                jsonb_build_object(
                  'id', oi.id,
                  'productId', oi.product_id,
                  'sellerOrderId', oi.seller_order_id,
                  'productName', oi.product_name,
                  'weight', oi.weight,
                  'quantity', oi.quantity,
                  'unitPrice', oi.unit_price,
                  'discountPercentage', oi.discount_percentage,
                  'discountedUnitPrice', oi.discounted_unit_price,
                  'lineTotal', oi.line_total
                )
              ) AS items
       FROM orders o
       JOIN seller_orders so ON so.order_id = o.id
       JOIN brands b ON b.id = so.brand_id
       JOIN order_items oi ON oi.seller_order_id = so.id
       WHERE o.buyer_id = $1
       GROUP BY o.id
       ORDER BY o.created_at DESC`,
      [req.user.id]
    );
    res.json({ orders: rows });
  } catch (err) {
    console.error('Order history error:', err);
    res.status(500).json({ error: 'Failed to load your order history.' });
  }
});

// POST /api/orders/checkout - Multi-vendor cart checkout creating parent order + per-seller suborders
router.post('/checkout', async (req, res) => {
  const { shippingName, shippingPhone, shippingAddress, addressId, paymentMethod = 'cod', notes, saveAddress, addressDetails } = req.body;
  if (!shippingName || !shippingPhone || !shippingAddress) {
    return res.status(400).json({ error: 'Recipient name, phone number, and delivery address are required.' });
  }
  if (!['cod', 'online'].includes(paymentMethod)) {
    return res.status(400).json({ error: 'Invalid payment method. Choose Cash on Delivery or Online Payment.' });
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const cartRes = await client.query('SELECT id FROM carts WHERE user_id = $1', [req.user.id]);
    if (cartRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Your shopping cart is empty.' });
    }
    const cartId = cartRes.rows[0].id;

    const itemsRes = await client.query(
      `SELECT ci.id AS cart_item_id, ci.product_id, ci.weight, ci.quantity,
              p.name, p.price, p.weight_options, p.available_quantity, p.availability_status,
              p.seller_id, p.brand_id,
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
       WHERE ci.cart_id = $1
       FOR UPDATE OF p`,
      [cartId]
    );

    if (itemsRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Your shopping cart is empty.' });
    }

    let resolvedAddressId = addressId || null;
    if (saveAddress && addressDetails && addressDetails.streetLine1 && addressDetails.city && addressDetails.postalCode) {
      const addrRes = await client.query(
        `INSERT INTO addresses (user_id, label, recipient_name, phone, street_line1, street_line2, city, state, postal_code)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING id`,
        [
          req.user.id,
          addressDetails.label || 'Home',
          shippingName.trim(),
          shippingPhone.trim(),
          addressDetails.streetLine1.trim(),
          addressDetails.streetLine2 || null,
          addressDetails.city.trim(),
          addressDetails.state || 'Kerala',
          addressDetails.postalCode.trim(),
        ]
      );
      resolvedAddressId = addrRes.rows[0].id;
    }

    // Group items by seller_id
    const bySeller = new Map();
    let totalSubtotal = 0;
    let totalDiscount = 0;

    for (const row of itemsRes.rows) {
      if (row.availability_status !== 'available' || row.available_quantity < row.quantity) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          error: `Insufficient stock for "${row.name}". Available: ${row.available_quantity}.`,
        });
      }
      const unitPrice = getWeightPrice(row, row.weight);
      const pct = Number(row.discount_percentage || 0);
      const discountedUnitPrice = computeDiscountedPrice(unitPrice, pct);
      const lineOrig = Number((unitPrice * row.quantity).toFixed(2));
      const lineNet = Number((discountedUnitPrice * row.quantity).toFixed(2));

      totalSubtotal += lineOrig;
      totalDiscount += lineOrig - lineNet;

      if (!bySeller.has(row.seller_id)) {
        bySeller.set(row.seller_id, {
          sellerId: row.seller_id,
          brandId: row.brand_id,
          subtotal: 0,
          discountTotal: 0,
          items: [],
        });
      }
      const group = bySeller.get(row.seller_id);
      group.subtotal += lineOrig;
      group.discountTotal += lineOrig - lineNet;
      group.items.push({
        ...row,
        unitPrice,
        pct,
        discountedUnitPrice,
        lineNet,
      });
    }

    const netSubtotal = Number((totalSubtotal - totalDiscount).toFixed(2));
    const deliveryCharge = calculateDeliveryCharge(netSubtotal);
    const totalAmount = Number((netSubtotal + deliveryCharge).toFixed(2));

    const orderNumber = `AK-${Date.now().toString().slice(-6)}-${crypto.randomBytes(2).toString('hex').toUpperCase()}`;
    const isOnlineTest = paymentMethod === 'online';
    const paymentStatus = isOnlineTest ? 'paid' : 'pending';

    const orderRes = await client.query(
      `INSERT INTO orders (
        order_number, buyer_id, address_id, shipping_name, shipping_phone, shipping_address,
        subtotal, discount_total, delivery_charge, total_amount, payment_method, payment_status, status, notes
      ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,'Order Placed',$13)
      RETURNING *`,
      [
        orderNumber,
        req.user.id,
        resolvedAddressId,
        shippingName.trim(),
        shippingPhone.trim(),
        shippingAddress.trim(),
        Number(totalSubtotal.toFixed(2)),
        Number(totalDiscount.toFixed(2)),
        deliveryCharge,
        totalAmount,
        paymentMethod,
        paymentStatus,
        notes || null,
      ]
    );
    const order = orderRes.rows[0];

    const sellerCount = bySeller.size;
    let idx = 1;
    const perSellerDelivery = sellerCount > 0 ? Number((deliveryCharge / sellerCount).toFixed(2)) : 0;

    for (const [, group] of bySeller.entries()) {
      const suborderNumber = `${orderNumber}-S${idx++}`;
      const sellerNet = Number((group.subtotal - group.discountTotal + perSellerDelivery).toFixed(2));
      const soRes = await client.query(
        `INSERT INTO seller_orders (
          order_id, seller_id, brand_id, suborder_number, subtotal, discount_total, delivery_charge, total_amount, status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,'Order Placed')
        RETURNING id`,
        [
          order.id,
          group.sellerId,
          group.brandId,
          suborderNumber,
          Number(group.subtotal.toFixed(2)),
          Number(group.discountTotal.toFixed(2)),
          perSellerDelivery,
          sellerNet,
        ]
      );
      const sellerOrderId = soRes.rows[0].id;

      for (const item of group.items) {
        await client.query(
          `INSERT INTO order_items (
            order_id, seller_order_id, product_id, seller_id, product_name, weight, quantity,
            unit_price, discount_percentage, discounted_unit_price, line_total
          ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
          [
            order.id,
            sellerOrderId,
            item.product_id,
            item.seller_id,
            item.name,
            item.weight,
            item.quantity,
            item.unitPrice,
            item.pct,
            item.discountedUnitPrice,
            item.lineNet,
          ]
        );

        const newStock = Math.max(0, item.available_quantity - item.quantity);
        await client.query(
          `UPDATE products
           SET available_quantity = $1,
               sales_count = sales_count + $2,
               availability_status = CASE WHEN $1 = 0 THEN 'out_of_stock' ELSE availability_status END,
               updated_at = NOW()
           WHERE id = $3`,
          [newStock, item.quantity, item.product_id]
        );
      }
    }

    const txRef = isOnlineTest ? `TEST-PAY-${crypto.randomBytes(5).toString('hex').toUpperCase()}` : null;
    await client.query(
      `INSERT INTO payments (order_id, provider, transaction_ref, amount, status, metadata)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [
        order.id,
        isOnlineTest ? 'razorpay_test' : 'cod',
        txRef,
        totalAmount,
        paymentStatus,
        JSON.stringify({ mode: process.env.PAYMENT_MODE || 'test' }),
      ]
    );

    await client.query('DELETE FROM cart_items WHERE cart_id = $1', [cartId]);
    await client.query('COMMIT');

    res.status(201).json({ order, transactionRef: txRef });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Checkout error:', err);
    res.status(500).json({ error: 'Checkout failed. Please try again.' });
  } finally {
    client.release();
  }
});

// PUT /api/orders/:orderId/cancel - Customer cancels an order if still Order Placed
router.put('/:orderId/cancel', async (req, res) => {
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const orderRes = await client.query('SELECT * FROM orders WHERE id = $1 AND buyer_id = $2', [
      req.params.orderId,
      req.user.id,
    ]);
    if (orderRes.rows.length === 0) {
      await client.query('ROLLBACK');
      return res.status(404).json({ error: 'Order not found.' });
    }
    const order = orderRes.rows[0];
    if (!['Order Placed', 'Confirmed'].includes(order.status)) {
      await client.query('ROLLBACK');
      return res.status(400).json({ error: 'Order cannot be cancelled after processing/shipping.' });
    }

    const items = await client.query('SELECT product_id, quantity FROM order_items WHERE order_id = $1', [order.id]);
    for (const it of items.rows) {
      await client.query(
        `UPDATE products
         SET available_quantity = available_quantity + $1,
             sales_count = GREATEST(0, sales_count - $1),
             availability_status = 'available'
         WHERE id = $2`,
        [it.quantity, it.product_id]
      );
    }

    await client.query("UPDATE seller_orders SET status = 'Cancelled', updated_at = NOW() WHERE order_id = $1", [
      order.id,
    ]);
    await client.query("UPDATE orders SET status = 'Cancelled', updated_at = NOW() WHERE id = $1", [order.id]);
    await client.query('COMMIT');
    res.json({ message: 'Order cancelled and stock restored.' });
  } catch (err) {
    await client.query('ROLLBACK');
    res.status(500).json({ error: 'Failed to cancel order.' });
  } finally {
    client.release();
  }
});

module.exports = router;
