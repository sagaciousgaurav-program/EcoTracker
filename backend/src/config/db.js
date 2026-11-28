/**
 * MongoDB connection.
 * - Production / normal dev: connects to MONGODB_URI (MongoDB Atlas).
 * - Local fallback: USE_IN_MEMORY_DB=true starts an embedded MongoDB via
 *   mongodb-memory-server (downloads a mongod binary on first run).
 */
const mongoose = require('mongoose');
const { env } = require('./env');

let memoryServer = null;

async function connectDB({ uri } = {}) {
  mongoose.set('strictQuery', true);
  let target = uri || env.mongoUri;

  if (!uri && env.useInMemoryDb) {
    // Lazy-require so production installs never need this package at runtime.
    const { MongoMemoryServer } = require('mongodb-memory-server');
    memoryServer = await MongoMemoryServer.create();
    target = memoryServer.getUri('ecotrack');
    console.log('[db] Using in-memory MongoDB (data is NOT persisted)');
  }

  await mongoose.connect(target, { serverSelectionTimeoutMS: 15000 });
  if (!env.isTest) console.log(`[db] Connected to MongoDB: ${mongoose.connection.name}`);
  return mongoose.connection;
}

async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = { connectDB, disconnectDB, isInMemory: () => Boolean(memoryServer) };
