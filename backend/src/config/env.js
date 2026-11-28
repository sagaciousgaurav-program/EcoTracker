/**
 * Centralised, validated environment configuration.
 * The server refuses to start if a required secret is missing, so we never
 * fall back to a hardcoded JWT secret by accident.
 */
const path = require('path');
require('dotenv').config({ path: path.resolve(__dirname, '../../.env') });

const toBool = (v, def = false) => (v === undefined || v === '' ? def : String(v).toLowerCase() === 'true');

const env = {
  nodeEnv: process.env.NODE_ENV || 'development',
  port: parseInt(process.env.PORT, 10) || 5000,
  mongoUri: process.env.MONGODB_URI || '',
  useInMemoryDb: toBool(process.env.USE_IN_MEMORY_DB, false),
  jwtSecret: process.env.JWT_SECRET || '',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
  timezone: process.env.APP_TIMEZONE || 'Asia/Kolkata',
  corsOrigin: process.env.CORS_ORIGIN || '*',
};

env.isTest = env.nodeEnv === 'test';
env.isProd = env.nodeEnv === 'production';

function assertEnv() {
  const problems = [];
  if (!env.jwtSecret || env.jwtSecret.length < 16) {
    problems.push('JWT_SECRET must be set and at least 16 characters long.');
  }
  if (!env.mongoUri && !env.useInMemoryDb) {
    problems.push('Set MONGODB_URI (Atlas) or USE_IN_MEMORY_DB=true for local development.');
  }
  if (env.isProd && env.useInMemoryDb) {
    problems.push('USE_IN_MEMORY_DB must not be used in production.');
  }
  if (problems.length) {
    const err = new Error(`Invalid environment configuration:\n - ${problems.join('\n - ')}`);
    err.isConfigError = true;
    throw err;
  }
}

module.exports = { env, assertEnv };
