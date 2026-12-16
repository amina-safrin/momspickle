const express = require('express');
const { query } = require('../config/db');
const { authenticate } = require('../middleware/auth');

const router = express.Router();
router.use(authenticate);

router.get('/', async (req, res) => {
  try {
    const { rows } = await query(
      'SELECT * FROM addresses WHERE user_id = $1 ORDER BY is_default DESC, created_at DESC',
      [req.user.id]
    );
    res.json({ addresses: rows });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch addresses.' });
  }
});

router.post('/', async (req, res) => {
  const { label = 'Home', recipientName, phone, streetLine1, streetLine2, city, state = 'Kerala', postalCode, isDefault = false } = req.body;
  if (!recipientName || !phone || !streetLine1 || !city || !postalCode) {
    return res.status(400).json({ error: 'Recipient name, phone, street, city, and PIN code are required.' });
  }
  try {
    if (isDefault) {
      await query('UPDATE addresses SET is_default = FALSE WHERE user_id = $1', [req.user.id]);
    }
    const { rows } = await query(
      `INSERT INTO addresses (user_id, label, recipient_name, phone, street_line1, street_line2, city, state, postal_code, is_default)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
       RETURNING *`,
      [req.user.id, label, recipientName.trim(), phone.trim(), streetLine1.trim(), streetLine2 || null, city.trim(), state.trim(), postalCode.trim(), Boolean(isDefault)]
    );
    res.status(201).json({ address: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to save address.' });
  }
});

router.delete('/:id', async (req, res) => {
  try {
    await query('DELETE FROM addresses WHERE id = $1 AND user_id = $2', [req.params.id, req.user.id]);
    res.json({ message: 'Address removed.' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to remove address.' });
  }
});

module.exports = router;
