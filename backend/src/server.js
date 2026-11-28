const { env, assertEnv } = require('./config/env');
const { connectDB, isInMemory } = require('./config/db');
const { seedAll } = require('./seed/seed');
const app = require('./app');

async function start() {
  assertEnv();
  await connectDB();
  // Always ensure reference data exists; if running in-memory, also load demo data
  await seedAll({ demo: isInMemory() });
  app.listen(env.port, '0.0.0.0', () => {
    console.log(`[server] EcoTrack API listening on http://localhost:${env.port}/api`);
    if (isInMemory()) {
      console.log('[server] Demo login: demo@ecotrack.app / DemoPass123');
    }
  });
}

start().catch((err) => {
  console.error('[server] Startup failed:', err.message);
  process.exit(1);
});
