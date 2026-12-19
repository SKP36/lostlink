const express = require('express');
const { body, param } = require('express-validator');
const {
  createClaim,
  getMyClaims,
  getClaimById,
  withdrawClaim,
} = require('../controllers/claimController');
const { protect } = require('../middleware/auth');
const validate = require('../middleware/validate');

const router = express.Router();

router.use(protect);

router.get('/mine', getMyClaims);
router.get(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid claim ID.')],
  validate,
  getClaimById
);
router.post(
  '/',
  [
    body('itemId').isMongoId().withMessage('A valid item ID is required.'),
    body('matchedItemId').optional({ nullable: true, checkFalsy: true }).isMongoId(),
    body('ownershipProof')
      .trim()
      .isLength({ min: 10, max: 1000 })
      .withMessage('Please describe distinguishing details (at least 10 characters).'),
    body('contactInfo')
      .trim()
      .isLength({ min: 3, max: 160 })
      .withMessage('Contact information is required.'),
  ],
  validate,
  createClaim
);
router.delete(
  '/:id',
  [param('id').isMongoId().withMessage('Invalid claim ID.')],
  validate,
  withdrawClaim
);

module.exports = router;
