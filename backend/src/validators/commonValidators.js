const { body, query } = require('express-validator');
const { AVATARS } = require('../models/User');

const updateProfileRules = [
  body('name').optional().isString().trim().isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('avatar').optional().isIn(AVATARS).withMessage(`Avatar must be one of: ${AVATARS.join(', ')}`),
  body('bio').optional().isString().trim().isLength({ max: 160 }).withMessage('Bio must be at most 160 characters'),
  body('dailyGoalKg').optional().isFloat({ min: 1, max: 100 }).withMessage('Daily goal must be between 1 and 100 kg').toFloat(),
];

const changePasswordRules = [
  body('currentPassword').isString().notEmpty().withMessage('Current password is required'),
  body('newPassword').isString().isLength({ min: 8, max: 128 }).withMessage('New password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('New password must contain a letter')
    .matches(/\d/).withMessage('New password must contain a number'),
  body('confirmPassword').custom((v, { req }) => {
    if (v !== req.body.newPassword) throw new Error('Passwords do not match');
    return true;
  }),
];

const paginationRules = [
  query('page').optional().isInt({ min: 1, max: 10000 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const analyticsRules = [
  query('days').optional().isInt({ min: 1, max: 31 }).toInt(),
  query('weeks').optional().isInt({ min: 1, max: 26 }).toInt(),
  query('months').optional().isInt({ min: 1, max: 24 }).toInt(),
  query('period').optional().isIn(['week', 'month', 'year', 'all']).withMessage('period must be week, month, year or all'),
];

const challengeListRules = [
  query('type').optional().isIn(['daily', 'weekly']).withMessage('type must be daily or weekly'),
];

module.exports = { updateProfileRules, changePasswordRules, paginationRules, analyticsRules, challengeListRules };
