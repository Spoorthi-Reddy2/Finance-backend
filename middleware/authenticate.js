/**
 * middleware/authenticate.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Verifies the JWT sent in the Authorization header.
 * If valid it attaches { userId, role } to req.user and calls next().
 * If missing or invalid it responds with 401.
 * ─────────────────────────────────────────────────────────────────────────────
 */

const jwt = require('jsonwebtoken');

function authenticate(req, res, next) {
  // The client must send:  Authorization: Bearer <token>
  const authHeader = req.headers['authorization'];
  const token      = authHeader && authHeader.split(' ')[1];

  if (!token) {
    return res.status(401).json({
      success: false,
      message: 'Access denied. No token provided. Please login first.',
    });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    req.user = { userId: decoded.userId, role: decoded.role };
    next();
  } catch (err) {
    const msg = err.name === 'TokenExpiredError'
      ? 'Token has expired. Please login again.'
      : 'Invalid token. Please login again.';
    return res.status(401).json({ success: false, message: msg });
  }
}

module.exports = authenticate;
