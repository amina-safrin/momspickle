const express = require('express');
const bcrypt = require('bcryptjs');
const crypto = require('crypto');
const { query, getClient } = require('../config/db');
const { signToken, authenticate } = require('../middleware/auth');
const { imageUpload } = require('../middleware/upload');
const { uploadImageFile } = require('../config/cloudinary');
const { slugify } = require('../utils/pricing');

const router = express.Router();

async function fetchFullUser(userId) {
  const { rows } = await query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.role, u.avatar_url, u.is_active, u.created_at,
            s.id AS seller_id, s.business_location, s.business_contact, s.fssai_number, s.verification_status,
            b.id AS brand_id, b.name AS brand_name, b.slug AS brand_slug, b.logo_url AS brand_logo
     FROM users u
     LEFT JOIN sellers s ON s.user_id = u.id
     LEFT JOIN brands b ON b.seller_id = s.id
     WHERE u.id = $1`,
    [userId]
  );
  return rows[0] || null;
}

// POST /api/auth/register/buyer
router.post('/register/buyer', async (req, res) => {
  const { fullName, email, phone, password } = req.body;
  if (!fullName || !email || !phone || !password) {
    return res.status(400).json({ error: 'Full name, email, phone, and password are required.' });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const client = await getClient();
  try {
    await client.query('BEGIN');
    const existing = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (existing.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const { rows } = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'buyer')
       RETURNING id`,
      [fullName.trim(), normalizedEmail, phone.trim(), passwordHash]
    );
    const userId = rows[0].id;
    await client.query('INSERT INTO carts (user_id) VALUES ($1)', [userId]);
    await client.query('COMMIT');

    const user = await fetchFullUser(userId);
    const token = signToken({ id: user.id, role: user.role });
    res.status(201).json({ token, user });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Buyer registration error:', err);
    res.status(500).json({ error: 'Failed to register buyer account.' });
  } finally {
    client.release();
  }
});

// POST /api/auth/register/seller
router.post('/register/seller', imageUpload.single('brandLogo'), async (req, res) => {
  const {
    fullName,
    email,
    phone,
    password,
    brandName,
    businessDescription,
    businessLocation,
    businessContact,
    sellerIntro,
    fssaiNumber,
  } = req.body;

  if (!fullName || !email || !phone || !password || !brandName || !businessDescription || !businessLocation) {
    return res.status(400).json({
      error: 'Full name, email, phone, password, brand name, description, and location are required.',
    });
  }
  if (password.length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters.' });
  }

  const normalizedEmail = email.trim().toLowerCase();
  const trimmedBrand = brandName.trim();
  const brandSlug = slugify(trimmedBrand);
  if (!brandSlug) {
    return res.status(400).json({ error: 'Please provide a valid brand name.' });
  }

  const client = await getClient();
  try {
    await client.query('BEGIN');

    const emailCheck = await client.query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (emailCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'An account with this email already exists.' });
    }

    const brandCheck = await client.query(
      'SELECT id FROM brands WHERE LOWER(name) = LOWER($1) OR slug = $2',
      [trimmedBrand, brandSlug]
    );
    if (brandCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(409).json({ error: 'This brand name is already taken. Please choose a unique brand name.' });
    }

    let logoUrl = '/uploads/seed/brand-default.svg';
    if (req.file) {
      logoUrl = await uploadImageFile(req.file.path, 'pickle-marketplace/brands');
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const userRes = await client.query(
      `INSERT INTO users (full_name, email, phone, password_hash, role)
       VALUES ($1, $2, $3, $4, 'seller')
       RETURNING id`,
      [fullName.trim(), normalizedEmail, phone.trim(), passwordHash]
    );
    const userId = userRes.rows[0].id;

    const contactInfo = (businessContact || phone).trim();
    const sellerRes = await client.query(
      `INSERT INTO sellers (user_id, business_location, business_contact, fssai_number, verification_status)
       VALUES ($1, $2, $3, $4, 'pending')
       RETURNING id`,
      [userId, businessLocation.trim(), contactInfo, fssaiNumber ? fssaiNumber.trim() : null]
    );
    const sellerId = sellerRes.rows[0].id;

    await client.query(
      `INSERT INTO brands (seller_id, name, slug, description, seller_intro, location, logo_url, contact_info)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [
        sellerId,
        trimmedBrand,
        brandSlug,
        businessDescription.trim(),
        (sellerIntro || `Homemade pickles crafted with care by ${fullName.trim()}.`).trim(),
        businessLocation.trim(),
        logoUrl,
        contactInfo,
      ]
    );

    await client.query(
      `INSERT INTO seller_verifications (seller_id, fssai_license_no, notes, status)
       VALUES ($1, $2, 'Initial seller registration submitted for admin verification.', 'pending')`,
      [sellerId, fssaiNumber ? fssaiNumber.trim() : null]
    );

    await client.query('COMMIT');

    const user = await fetchFullUser(userId);
    const token = signToken({ id: user.id, role: user.role });
    res.status(201).json({ token, user });
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Seller registration error:', err);
    res.status(500).json({ error: 'Failed to register seller account.' });
  } finally {
    client.release();
  }
});

// POST /api/auth/login
router.post('/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return res.status(400).json({ error: 'Email and password are required.' });
  }

  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query('SELECT id, password_hash, is_active FROM users WHERE email = $1', [normalizedEmail]);
    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }
    const found = rows[0];
    if (!found.is_active) {
      return res.status(403).json({ error: 'Account is deactivated. Please contact support.' });
    }
    const valid = await bcrypt.compare(password, found.password_hash);
    if (!valid) {
      return res.status(401).json({ error: 'Invalid email or password.' });
    }

    const user = await fetchFullUser(found.id);
    const token = signToken({ id: user.id, role: user.role });
    res.json({ token, user });
  } catch (err) {
    console.error('Login error:', err);
    res.status(500).json({ error: 'Login failed.' });
  }
});

// POST /api/auth/forgot-password
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;
  if (!email) {
    return res.status(400).json({ error: 'Email is required.' });
  }
  try {
    const normalizedEmail = email.trim().toLowerCase();
    const { rows } = await query('SELECT id FROM users WHERE email = $1', [normalizedEmail]);
    if (rows.length === 0) {
      return res.json({
        message: 'If an account matches this email, a password reset link has been generated.',
      });
    }
    const token = crypto.randomBytes(24).toString('hex');
    const expires = new Date(Date.now() + 60 * 60 * 1000);
    await query('UPDATE users SET reset_token = $1, reset_token_expires = $2 WHERE id = $3', [
      token,
      expires,
      rows[0].id,
    ]);
    res.json({
      message: 'Password reset token generated. Use it within 1 hour to reset your password.',
      devResetToken: process.env.NODE_ENV !== 'production' ? token : undefined,
    });
  } catch (err) {
    console.error('Forgot password error:', err);
    res.status(500).json({ error: 'Failed to process password reset request.' });
  }
});

// POST /api/auth/reset-password
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;
  if (!token || !newPassword || newPassword.length < 6) {
    return res.status(400).json({ error: 'Valid reset token and password (min 6 chars) are required.' });
  }
  try {
    const { rows } = await query(
      'SELECT id FROM users WHERE reset_token = $1 AND reset_token_expires > NOW()',
      [token.trim()]
    );
    if (rows.length === 0) {
      return res.status(400).json({ error: 'Reset token is invalid or expired.' });
    }
    const hash = await bcrypt.hash(newPassword, 10);
    await query(
      'UPDATE users SET password_hash = $1, reset_token = NULL, reset_token_expires = NULL, updated_at = NOW() WHERE id = $2',
      [hash, rows[0].id]
    );
    res.json({ message: 'Password updated successfully. You can now log in.' });
  } catch (err) {
    console.error('Reset password error:', err);
    res.status(500).json({ error: 'Failed to reset password.' });
  }
});

// GET /api/auth/me
router.get('/me', authenticate, async (req, res) => {
  const user = await fetchFullUser(req.user.id);
  res.json({ user });
});

// PUT /api/auth/profile
router.put('/profile', authenticate, async (req, res) => {
  const { fullName, phone } = req.body;
  if (!fullName || !phone) {
    return res.status(400).json({ error: 'Full name and phone are required.' });
  }
  try {
    await query(
      'UPDATE users SET full_name = $1, phone = $2, updated_at = NOW() WHERE id = $3',
      [fullName.trim(), phone.trim(), req.user.id]
    );
    const user = await fetchFullUser(req.user.id);
    res.json({ user });
  } catch (err) {
    console.error('Profile update error:', err);
    res.status(500).json({ error: 'Failed to update profile.' });
  }
});

module.exports = router;
