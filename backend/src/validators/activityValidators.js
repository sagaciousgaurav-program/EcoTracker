const { body, query, param } = require('express-validator');

const CATEGORIES = ['transport', 'electricity', 'food', 'lifestyle'];
const TYPE_RE = /^[a-z_]{2,40}$/;

const idParam = [param('id').isMongoId().withMessage('Invalid id')];

// NOTE: co2Emission / points are intentionally NOT accepted – they are computed on the server.
const calculateRules = [
  body('category').isIn(CATEGORIES).withMessage(`Category must be one of: ${CATEGORIES.join(', ')}`),
  body('activityType').isString().matches(TYPE_RE).withMessage('Invalid activity type'),
  body('quantity').isFloat({ gt: 0, max: 100000 }).withMessage('Quantity must be a positive number').toFloat(),
];

const createActivityRules = [
  ...calculateRules,
  body('note').optional().isString().trim().isLength({ max: 200 }).withMessage('Note must be at most 200 characters'),
  body('occurredAt').optional().isISO8601().withMessage('occurredAt must be an ISO-8601 date'),
];

const updateActivityRules = [
  ...idParam,
  body('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  body('activityType').optional().isString().matches(TYPE_RE).withMessage('Invalid activity type'),
  body('quantity').optional().isFloat({ gt: 0, max: 100000 }).withMessage('Quantity must be a positive number').toFloat(),
  body('note').optional().isString().trim().isLength({ max: 200 }),
  body('occurredAt').optional().isISO8601().withMessage('occurredAt must be an ISO-8601 date'),
  body().custom((b) => {
    if (b.activityType && !b.category) throw new Error('Provide category when changing activityType');
    return true;
  }),
];

const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const listActivityRules = [
  query('category').optional().isIn(CATEGORIES).withMessage('Invalid category'),
  query('activityType').optional().matches(TYPE_RE),
  query('date').optional().matches(DATE_RE).withMessage('date must be YYYY-MM-DD'),
  query('from').optional().matches(DATE_RE).withMessage('from must be YYYY-MM-DD'),
  query('to').optional().matches(DATE_RE).withMessage('to must be YYYY-MM-DD'),
  query('page').optional().isInt({ min: 1, max: 10000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = { calculateRules, createActivityRules, updateActivityRules, listActivityRules, idParam, CATEGORIES };
