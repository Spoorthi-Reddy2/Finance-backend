const bcrypt = require('bcryptjs');
const db = require('../db/database');
const { validateUpdateUser, validateRegister } = require('../middleware/validate');
const { ROLES } = require('../config/constants');

// Safe projection — never return password hash
const SAFE_COLS = 'id, name, email, role, status, created_at, updated_at';


// ── GET /users/me ────────────────────────────────────────────────────────────
function getMe(req, res, next) {
  try {
    if (!req.user || !req.user.userId) {
      return res.status(401).json({ success: false, message: 'Unauthorized' });
    }

    const user = db
      .prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`)
      .get(req.user.userId);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}


// ── GET /users (Admin) ───────────────────────────────────────────────────────
function getAllUsers(req, res, next) {
  try {
    if (req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const { role, status, search, page = 1, limit = 10 } = req.query;

    let sql = `SELECT ${SAFE_COLS} FROM users WHERE 1=1`;
    const params = [];

    if (role) {
      sql += ' AND role = ?';
      params.push(role);
    }

    if (status) {
      sql += ' AND status = ?';
      params.push(status);
    }

    if (search) {
      sql += ' AND (name LIKE ? OR LOWER(email) LIKE ?)';
      params.push(`%${search}%`, `%${search.toLowerCase()}%`);
    }

    sql += ' ORDER BY created_at DESC LIMIT ? OFFSET ?';

    const offset = (page - 1) * limit;
    params.push(Number(limit), Number(offset));

    const users = db.prepare(sql).all(...params);

    res.json({
      success: true,
      data: users,
      count: users.length,
      page: Number(page),
    });
  } catch (err) {
    next(err);
  }
}


// ── GET /users/:id ───────────────────────────────────────────────────────────
function getUserById(req, res, next) {
  try {
    const user = db
      .prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`)
      .get(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    res.json({ success: true, data: user });
  } catch (err) {
    next(err);
  }
}


// ── POST /users (Admin) ──────────────────────────────────────────────────────
function createUser(req, res, next) {
  try {
    if (req.user.role !== ROLES.ADMIN) {
      return res.status(403).json({ success: false, message: 'Forbidden' });
    }

    const errors = validateRegister(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, errors });
    }

    const { name, email, password, role } = req.body;

    const assignedRole =
      role && Object.values(ROLES).includes(role)
        ? role
        : ROLES.VIEWER;

    const existing = db
      .prepare('SELECT id FROM users WHERE email = ?')
      .get(email.toLowerCase());

    if (existing) {
      return res.status(409).json({
        success: false,
        message: 'Email already in use.',
      });
    }

    const hashed = bcrypt.hashSync(password, 12);

    const result = db
      .prepare(
        `INSERT INTO users (name, email, password, role)
         VALUES (?, ?, ?, ?)`
      )
      .run(name.trim(), email.toLowerCase(), hashed, assignedRole);

    const created = db
      .prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`)
      .get(result.lastInsertRowid);

    res.status(201).json({
      success: true,
      message: 'User created.',
      data: created,
    });
  } catch (err) {
    next(err);
  }
}


// ── PUT /users/:id ───────────────────────────────────────────────────────────
function updateUser(req, res, next) {
  try {
    const errors = validateUpdateUser(req.body);
    if (errors.length) {
      return res.status(400).json({ success: false, errors });
    }

    const user = db
      .prepare(`SELECT * FROM users WHERE id = ?`)
      .get(req.params.id);

    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found.' });
    }

    const { name, role, status, password } = req.body;

    // Validate role
    if (role && !Object.values(ROLES).includes(role)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid role',
      });
    }

    let hashedPassword = user.password;
    if (password) {
      hashedPassword = bcrypt.hashSync(password, 12);
    }

    db.prepare(
      `UPDATE users
       SET name = ?,
           role = ?,
           status = ?,
           password = ?,
           updated_at = CURRENT_TIMESTAMP
       WHERE id = ?`
    ).run(
      name ? name.trim() : user.name,
      role || user.role,
      status || user.status,
      hashedPassword,
      req.params.id
    );

    const updated = db
      .prepare(`SELECT ${SAFE_COLS} FROM users WHERE id = ?`)
      .get(req.params.id);

    res.json({
      success: true,
      message: 'User updated.',
      data: updated,
    });
  } catch (err) {
    next(err);
  }
}


// ── DELETE /users/:id ────────────────────────────────────────────────────────
function deleteUser(req, res, next) {
  try {
    if (Number(req.params.id) === req.user.userId) {
      return res.status(400).json({
        success: false,
        message: 'You cannot delete your own account.',
      });
    }

    const result = db
      .prepare('DELETE FROM users WHERE id = ?')
      .run(req.params.id);

    if (result.changes === 0) {
      return res.status(404).json({
        success: false,
        message: 'User not found.',
      });
    }

    res.json({
      success: true,
      message: 'User deleted successfully.',
    });
  } catch (err) {
    next(err);
  }
}


// ── EXPORTS ──────────────────────────────────────────────────────────────────
module.exports = {
  getMe,
  getAllUsers,
  getUserById,
  createUser,
  updateUser,
  deleteUser,
};