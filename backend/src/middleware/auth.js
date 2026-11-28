const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');
const asyncHandler = require('../utils/asyncHandler');

/** Requires a valid "Authorization: Bearer <JWT>" header; attaches req.user. */
const protect = asyncHandler(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw ApiError.unauthorized('Missing or malformed Authorization header');

  let payload;
  try {
    payload = jwt.verify(token, env.jwtSecret);
  } catch (err) {
    throw ApiError.unauthorized(err.name === 'TokenExpiredError' ? 'Session expired, please log in again' : 'Invalid token');
  }

  const user = await User.findById(payload.sub).select('_id name email avatar totalPoints level').lean();
  if (!user) throw ApiError.unauthorized('User no longer exists');
  req.user = user;
  next();
});

module.exports = { protect };
