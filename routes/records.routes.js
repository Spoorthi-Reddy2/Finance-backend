const router       = require('express').Router();
const authenticate = require('../middleware/authenticate');
const authorize    = require('../middleware/authorize');
const ctrl         = require('../controllers/records.controller');

// All authenticated users can view
router.get ('/',    authenticate, ctrl.getRecords);
router.get ('/:id', authenticate, ctrl.getRecordById);

// Only admin can mutate
router.post  ('/',    authenticate, authorize('admin'), ctrl.createRecord);
router.put   ('/:id', authenticate, authorize('admin'), ctrl.updateRecord);
router.delete('/:id', authenticate, authorize('admin'), ctrl.deleteRecord);

module.exports = router;

