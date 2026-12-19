const express = require('express');
const { body, param } = require('express-validator');
const {
  getAdminOverview,
  listAllClaims,
  reviewClaim,
  updateItemStatus,
} = require('../controllers/adminController');
const { protect, requireAdmin } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect, requireAdmin);

router.get('/overview', getAdminOverview);
router.get('/claims', listAllClaims);
router.patch(
  '/claims/:id/review',
  [
    param('id').isMongoId().withMessage('Invalid claim ID.'),
    body('status').isIn(['approved', 'rejected']).withMessage('Status must be approved or rejected.'),
    body('adminNote').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  reviewClaim
);
router.patch(
  '/items/:id/status',
  [
    param('id').isMongoId().withMessage('Invalid item ID.'),
    body('status')
      .isIn(['open', 'claimed', 'resolved', 'archived'])
      .withMessage('Invalid item status.'),
  ],
  validate,
  updateItemStatus
);

module.exports = router;
