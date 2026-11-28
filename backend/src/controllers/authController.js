const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/response');
const authService = require('../services/authService');
const { User } = require('../models');

exports.register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.validatedBody;
  const result = await authService.register({ name, email, password });
  sendSuccess(res, result, 'Account created successfully', 201);
});

exports.login = asyncHandler(async (req, res) => {
  const result = await authService.login(req.validatedBody);
  sendSuccess(res, result, 'Logged in successfully');
});

exports.me = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user._id);
  sendSuccess(res, { user: user.toJSON() });
});

/**
 * JWTs are stateless, so logout is performed by the client deleting its token.
 * This endpoint exists so clients have a uniform flow and for future token
 * blacklisting.
 */
exports.logout = asyncHandler(async (_req, res) => {
  sendSuccess(res, null, 'Logged out');
});
