const { body } = require('express-validator');

const registerRules = [
  body('name').isString().withMessage('Name is required').bail().trim()
    .isLength({ min: 2, max: 60 }).withMessage('Name must be 2–60 characters'),
  body('email').isString().withMessage('Email is required').bail().trim()
    .isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().withMessage('Password is required').bail()
    .isLength({ min: 8, max: 128 }).withMessage('Password must be at least 8 characters')
    .matches(/[A-Za-z]/).withMessage('Password must contain a letter')
    .matches(/\d/).withMessage('Password must contain a number'),
  body('confirmPassword').custom((value, { req }) => {
    if (value !== req.body.password) throw new Error('Passwords do not match');
    return true;
  }),
];

const loginRules = [
  body('email').isString().withMessage('Email is required').bail().trim()
    .isEmail().withMessage('Enter a valid email address').normalizeEmail({ gmail_remove_dots: false }),
  body('password').isString().withMessage('Password is required').bail()
    .notEmpty().withMessage('Password is required'),
];

module.exports = { registerRules, loginRules };
