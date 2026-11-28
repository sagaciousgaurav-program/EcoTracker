/**
 * Database seeder.
 * - Upserts EmissionFactors and Achievements from JSON files (safe to re-run).
 * - Generates active daily/weekly Challenge instances for the current period.
 * - With { demo: true } (or --demo CLI flag), also creates realistic demo users
 *   and sample activities so the leaderboard and analytics look populated out of the box.
 */
const bcrypt = require('bcryptjs');
const { EmissionFactor, Achievement, User, Activity } = require('../models');
const factors = require('./emissionFactors.json');
const achievements = require('./achievements.json');
const challengeService = require('../services/challengeService');
const activityService = require('../services/activityService');
const pointsService = require('../services/pointsService');
const { connectDB, disconnectDB } = require('../config/db');
const { DAY_MS } = require('../utils/dates');

async function seedReferenceData() {
  for (const f of factors) {
    // eslint-disable-next-line no-await-in-loop
    await EmissionFactor.updateOne({ key: f.key }, { $set: f }, { upsert: true });
  }
  for (const a of achievements) {
    // eslint-disable-next-line no-await-in-loop
    await Achievement.updateOne({ key: a.key }, { $set: a }, { upsert: true });
  }
  await challengeService.ensureCurrentChallenges(new Date(), { force: true });
}

const DEMO_USERS = [
  { name: 'Aarav Sharma', email: 'aarav@demo.ecotrack.app', avatar: 'tree', bonus: 620 },
  { name: 'Priya Nair', email: 'priya@demo.ecotrack.app', avatar: 'flower', bonus: 380 },
  { name: 'Rohan Verma', email: 'rohan@demo.ecotrack.app', avatar: 'bike', bonus: 210 },
  { name: 'Ananya Patel', email: 'ananya@demo.ecotrack.app', avatar: 'earth', bonus: 95 },
  { name: 'Demo Student', email: 'demo@ecotrack.app', avatar: 'leaf', bonus: 180 },
];

async function seedDemoData() {
  const passwordHash = await bcrypt.hash('DemoPass123', 10);
  const now = Date.now();

  for (const u of DEMO_USERS) {
    // eslint-disable-next-line no-await-in-loop
    let user = await User.findOne({ email: u.email });
    if (!user) {
      // eslint-disable-next-line no-await-in-loop
      user = await User.create({ name: u.name, email: u.email, passwordHash, avatar: u.avatar });
      // eslint-disable-next-line no-await-in-loop
      await pointsService.award({
        userId: user._id,
        points: u.bonus,
        source: 'bonus',
        sourceId: 'seed-welcome',
        description: 'Historical eco-points',
      });
    }
  }

  const demoUser = await User.findOne({ email: 'demo@ecotrack.app' });
  if (demoUser && (await Activity.countDocuments({ userId: demoUser._id })) === 0) {
    const sampleLogs = [
      { category: 'transport', activityType: 'walking', quantity: 2.5, daysAgo: 0, note: 'Morning walk to college' },
      { category: 'food', activityType: 'vegetarian_meal', quantity: 2, daysAgo: 0, note: 'Lunch and dinner' },
      { category: 'lifestyle', activityType: 'reusable_bottle', quantity: 3, daysAgo: 0, note: 'Refilled steel bottle' },
      { category: 'transport', activityType: 'bus', quantity: 8, daysAgo: 1, note: 'City bus commute' },
      { category: 'electricity', activityType: 'grid_electricity', quantity: 3.2, daysAgo: 1, note: 'Hostel room share' },
      { category: 'transport', activityType: 'cycling', quantity: 5, daysAgo: 2, note: 'Evening ride' },
      { category: 'food', activityType: 'vegetarian_meal', quantity: 3, daysAgo: 2, note: 'Home-cooked meals' },
      { category: 'transport', activityType: 'train', quantity: 14, daysAgo: 3, note: 'Metro trip' },
      { category: 'transport', activityType: 'motorcycle', quantity: 6, daysAgo: 4, note: 'Quick errand' },
      { category: 'electricity', activityType: 'grid_electricity', quantity: 4.5, daysAgo: 5, note: 'Daily meter reading' },
    ];
    for (const s of sampleLogs) {
      // eslint-disable-next-line no-await-in-loop
      await activityService.create(demoUser._id, {
        category: s.category,
        activityType: s.activityType,
        quantity: s.quantity,
        note: s.note,
        occurredAt: new Date(now - s.daysAgo * DAY_MS).toISOString(),
      });
    }
  }
}

async function seedAll({ demo = false } = {}) {
  await seedReferenceData();
  if (demo) await seedDemoData();
}

if (require.main === module) {
  const demo = process.argv.includes('--demo');
  connectDB()
    .then(() => seedAll({ demo }))
    .then(() => {
      console.log(`[seed] Completed (demo=${demo})`);
      return disconnectDB();
    })
    .catch((err) => {
      console.error('[seed] Failed:', err);
      process.exit(1);
    });
}

module.exports = { seedReferenceData, seedDemoData, seedAll };
