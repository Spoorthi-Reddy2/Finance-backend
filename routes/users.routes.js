const router       = require('express').Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const ctrl         = require('../controllers/users.controller');

// GET /users/me  – any authenticated user (must be BEFORE /:id)
router.get('/me', authenticate, ctrl.getMe);

// Everything below is admin-only
router.get   ('/',    authenticate, authorize('admin'), ctrl.getAllUsers);
router.get   ('/:id', authenticate, authorize('admin'), ctrl.getUserById);
router.post  ('/',    authenticate, authorize('admin'), ctrl.createUser);
router.put   ('/:id', authenticate, authorize('admin'), ctrl.updateUser);
router.delete('/:id', authenticate, authorize('admin'), ctrl.deleteUser);

module.exports = router;
