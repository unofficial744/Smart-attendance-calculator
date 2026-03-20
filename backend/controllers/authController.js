/* =============================================================
   controllers/authController.js  —  Register · Login · Profile
   ============================================================= */

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../db/database');
require('dotenv').config();

function makeToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

/* ── Register ─────────────────────────────────────────────── */
async function register(req, res) {
  try {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      return res.status(400).json({ success: false, message: 'Name, email and password are required.' });
    }
    if (password.length < 6) {
      return res.status(400).json({ success: false, message: 'Password must be at least 6 characters.' });
    }

    const exists = db.prepare('SELECT id FROM users WHERE email = ?').get(email.trim().toLowerCase());
    if (exists) {
      return res.status(409).json({ success: false, message: 'This email is already registered.' });
    }

    const hashed = await bcrypt.hash(password, 12);
    const result = db.prepare(
      'INSERT INTO users (name, email, password) VALUES (?, ?, ?)'
    ).run(name.trim(), email.trim().toLowerCase(), hashed);

    const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(result.lastInsertRowid);

    res.status(201).json({ success: true, message: 'Account created!', token: makeToken(user), user });
  } catch (err) {
    console.error('[register]', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

/* ── Login ────────────────────────────────────────────────── */
async function login(req, res) {
  try {
    const { email, password } = req.body;
    if (!email || !password) {
      return res.status(400).json({ success: false, message: 'Email and password are required.' });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.trim().toLowerCase());
    if (!user || !(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ success: false, message: 'Incorrect email or password.' });
    }

    const safe = { id: user.id, name: user.name, email: user.email, created_at: user.created_at };
    res.json({ success: true, message: 'Welcome back, ' + user.name + '!', token: makeToken(safe), user: safe });
  } catch (err) {
    console.error('[login]', err);
    res.status(500).json({ success: false, message: 'Server error. Please try again.' });
  }
}

/* ── Get Current User ─────────────────────────────────────── */
function getMe(req, res) {
  const user = db.prepare('SELECT id, name, email, created_at FROM users WHERE id = ?').get(req.user.id);
  if (!user) return res.status(404).json({ success: false, message: 'User not found.' });
  res.json({ success: true, user });
}

module.exports = { register, login, getMe };
