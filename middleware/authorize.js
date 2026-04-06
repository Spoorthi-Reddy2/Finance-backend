/**
 * middleware/authorize.js
 * ─────────────────────────────────────────────────────────────────────────────
 * Role-based access control middleware factory.
 *
 * Usage:
 *   router.post('/records', authenticate, authorize('admin'), createRecord);
 *   router.get('/insights', authenticate, authorize('analyst','admin'), getInsights);
 *
 * Returns 403 if the authenticated user does not hold one of the allowed roles.
 * ─────────────────────────────────────────────────────────────────────────────
 */

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      // Should never reach here if authenticate runs first, but guard anyway
      return res.status(401).json({ success: false, message: 'Not authenticated.' });
    }

    if (!allowedRoles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Forbidden. This action requires one of: [${allowedRoles.join(', ')}]. Your role: ${req.user.role}.`,
      });
    }

    next();
  };
}

module.exports = authorize;
