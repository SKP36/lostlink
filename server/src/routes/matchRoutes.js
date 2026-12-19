const express = require('express');
const { body, param } = require('express-validator');
const {
  listMatches,
  getMatchesForItem,
  recomputeMatchesForItem,
  updateMatchStatus,
} = require('../controllers/matchController');
const { protect, optionalAuth } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.get('/', optionalAuth, listMatches);
router.get(
  '/item/:itemId',
  [param('itemId').isMongoId().withMessage('Invalid item ID.')],
  validate,
  getMatchesForItem
);
router.post(
  '/recompute/:itemId',
  protect,
  [param('itemId').isMongoId().withMessage('Invalid item ID.')],
  validate,
  recomputeMatchesForItem
);
router.patch(
  '/:id/status',
  protect,
  [
    param('id').isMongoId().withMessage('Invalid match ID.'),
    body('status').isIn(['suggested', 'dismissed', 'confirmed']).withMessage('Invalid match status.'),
  ],
  validate,
  updateMatchStatus
);

module.exports = router;
