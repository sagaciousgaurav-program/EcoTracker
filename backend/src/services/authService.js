const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { User } = require('../models');
const { env } = require('../config/env');
const ApiError = require('../utils/ApiError');

const SALT_ROUNDS = 10;

const signToken = (user) => jwt.sign({ sub: user._id.toString() }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

async function register({ name, email, password }) {
  const exists = await User.exists({ email: email.toLowerCase() });
  if (exists) throw ApiError.conflict('An account with this email already exists', 'EMAIL_IN_USE');
  const passwordHash = await bcrypt.hash(password, SALT_ROUNDS);
  let user;
  try {
    user = await User.create({ name, email, passwordHash });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('An account with this email already exists', 'EMAIL_IN_USE');
    throw err;
  }
  return { user: user.toJSON(), token: signToken(user) };
}

async function login({ email, password }) {
  const user = await User.findOne({ email: email.toLowerCase() }).select('+passwordHash');
  // Same message for unknown email and wrong password (avoid account enumeration)
  const ok = user ? await bcrypt.compare(password, user.passwordHash) : false;
  if (!ok) throw new ApiError(401, 'Invalid email or password', 'INVALID_CREDENTIALS');
  return { user: user.toJSON(), token: signToken(user) };
}

async function changePassword(userId, { currentPassword, newPassword }) {
  const user = await User.findById(userId).select('+passwordHash');
  if (!user) throw ApiError.notFound('User not found');
  const ok = await bcrypt.compare(currentPassword, user.passwordHash);
  if (!ok) throw new ApiError(400, 'Current password is incorrect', 'INVALID_PASSWORD');
  user.passwordHash = await bcrypt.hash(newPassword, SALT_ROUNDS);
  await user.save();
}

module.exports = { register, login, changePassword, signToken };
