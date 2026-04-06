/**
 * controllers/auth.controller.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Handles user registration and login.
 * On successful login, returns a signed JWT that the client includes in
 * subsequent requests via  Authorization: Bearer <token>
 * ─────────────────────────────────────────────────────────────────────────────
 */

const bcrypt = require('bcryptjs');
const jwt    = require('jsonwebtoken');
const db     = require('../db/database');
const { validateRegister } = require('../middleware/validate');
const { ROLES }            = require('../config/constants');

// ── POST /auth/register ───────────────────────────────────────────────────────
function register(req, res, next) {
  try {
    const errors = validateRegister(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, errors });
    }

    const { name, email, password, role } = req.body;

    // Only allow known roles; default to viewer if not supplied / invalid
    const assignedRole = role && Object.values(ROLES).includes(role) ? role : ROLES.VIEWER;

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'An account with this email already exists.',
      });
    }
    const hashed = bcrypt.hashSync(password, 12);
    const result = db.prepare(
      `INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)`
    ).run(name.trim(), email.toLowerCase(), hashed, assignedRole);

    return res.status(201).json({
      success: true,
      message: 'Registration successful.',
      data: {
        id:    result.lastInsertRowid,
        name:  name.trim(),
        email: email.toLowerCase(),
        role:  assignedRole,
      },
    });
  } catch (err) {
    next(err);
  }
}
function login(req, res, next) {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'email and password are required.',
      });
    }

    const user = db.prepare('SELECT * FROM users WHERE email = ?').get(
      email.toLowerCase()
    );

    if (!user || !bcrypt.compareSync(password, user.password)) {
      return res.status(401).json({
        success: false,
        message: 'Invalid email or password.',
      });
    }

    if (user.status === 'inactive') {
      return res.status(403).json({
        success: false,
        message: 'Your account has been deactivated. Contact an administrator.',
      });
    }
    const token = jwt.sign(
      { userId: user.id, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN || '24h' }
    );

    return res.status(200).json({
      success: true,
      message: 'Login successful.',
      token,
      user: {
        id:    user.id,
        name:  user.name,
        email: user.email,
        role:  user.role,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = { register, login };
