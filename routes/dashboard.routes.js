const router       = require('express').Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const ctrl         = require('../controllers/dashboard.controller');

// Available to all authenticated roles
router.get('/summary', authenticate, ctrl.getSummary);
router.get('/recent',  authenticate, ctrl.getRecentActivity);

// Analyst + Admin only
router.get('/by-category',    authenticate, authorize('analyst', 'admin'), ctrl.getByCategory);
router.get('/trends',         authenticate, authorize('analyst', 'admin'), ctrl.getMonthlyTrends);
router.get('/top-categories', authenticate, authorize('analyst', 'admin'), ctrl.getTopCategories);

module.exports = router;
