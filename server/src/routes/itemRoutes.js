const express = require('express');
const { body, param } = require('express-validator');
const {
  listItems,
  getPublicStats,
  getItemById,
  createItem,
  updateItem,
  deleteItem,
} = require('../controllers/itemController');
const { protect, optionalAuth } = require('../middleware/auth');
const upload = require('../middleware/upload');
const validate = require('../middleware/validate');
const { ITEM_CATEGORIES, ITEM_TYPES } = require('../utils/constants');

const router = express.Router();

const itemValidation = [
  body('type').isIn(ITEM_TYPES).withMessage('Report type must be "lost" or "found".'),
  body('title').trim().isLength({ min: 3, max: 100 }).withMessage('Title must be 3–100 characters.'),
  body('description')
    .trim()
    .isLength({ min: 10, max: 1500 })
    .withMessage('Description must be 10–1500 characters.'),
  body('category').isIn(ITEM_CATEGORIES).withMessage('Please choose a valid category.'),
  body('location')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('Location must be 2–120 characters.'),
  body('dateOccurred').isISO8601().withMessage('Please provide a valid date.'),
  body('locationDetail').optional().trim().isLength({ max: 200 }),
  body('color').optional().trim().isLength({ max: 40 }),
  body('brand').optional().trim().isLength({ max: 60 }),
  body('contactPreference').optional().isIn(['platform', 'email', 'phone']),
];

router.get('/stats', getPublicStats);
router.get('/', optionalAuth, listItems);
router.get('/:id', [param('id').isMongoId().withMessage('Invalid item ID.')], validate, optionalAuth, getItemById);

router.post(
  '/',
  protect,
  upload.single('image'),
  itemValidation,
  validate,
  createItem
);

router.put(
  '/:id',
  protect,
  upload.single('image'),
  [
    param('id').isMongoId().withMessage('Invalid item ID.'),
    body('title').optional().trim().isLength({ min: 3, max: 100 }),
    body('description').optional().trim().isLength({ min: 10, max: 1500 }),
    body('category').optional().isIn(ITEM_CATEGORIES),
    body('location').optional().trim().isLength({ min: 2, max: 120 }),
    body('dateOccurred').optional().isISO8601(),
    body('color').optional().trim().isLength({ max: 40 }),
    body('brand').optional().trim().isLength({ max: 60 }),
    body('contactPreference').optional().isIn(['platform', 'email', 'phone']),
  ],
  validate,
  updateItem
);

router.delete(
  '/:id',
  protect,
  [param('id').isMongoId().withMessage('Invalid item ID.')],
  validate,
  deleteItem
);

module.exports = router;
