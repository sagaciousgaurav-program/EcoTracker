process.env.NODE_ENV = 'test';
process.env.USE_IN_MEMORY_DB = 'true';
process.env.JWT_SECRET = 'test_jwt_secret_key_for_ecotrack_12345';

const { describe, test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const app = require('../src/app');
const { connectDB, disconnectDB } = require('../src/config/db');
const { seedReferenceData } = require('../src/seed/seed');

describe('EcoTrack REST API Integration Tests', () => {
  let aliceToken;
  let bobToken;
  let walkActivityId;

  before(async () => {
    await connectDB();
    await seedReferenceData();
  });

  after(async () => {
    await disconnectDB();
  });

  test('1. Registration & Login flow', async () => {
    const reg = await request(app).post('/api/auth/register').send({
      name: 'Alice Green',
      email: 'alice@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(reg.status, 201);
    assert.equal(reg.body.success, true);
    assert.ok(reg.body.data.token);
    assert.equal(reg.body.data.user.passwordHash, undefined);
    aliceToken = reg.body.data.token;

    const bob = await request(app).post('/api/auth/register').send({
      name: 'Bob Leaf',
      email: 'bob@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(bob.status, 201);
    bobToken = bob.body.data.token;

    const login = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'Password123',
    });
    assert.equal(login.status, 200);
    assert.ok(login.body.data.token);
  });

  test('2. Invalid credentials & duplicate registration', async () => {
    const badLogin = await request(app).post('/api/auth/login').send({
      email: 'alice@example.com',
      password: 'WrongPassword1',
    });
    assert.equal(badLogin.status, 401);
    assert.equal(badLogin.body.error.code, 'INVALID_CREDENTIALS');

    const dup = await request(app).post('/api/auth/register').send({
      name: 'Alice Clone',
      email: 'alice@example.com',
      password: 'Password123',
      confirmPassword: 'Password123',
    });
    assert.equal(dup.status, 409);
  });

  test('3. JWT authentication & unauthorized access', async () => {
    const noToken = await request(app).get('/api/auth/me');
    assert.equal(noToken.status, 401);

    const badToken = await request(app).get('/api/auth/me').set('Authorization', 'Bearer invalid.jwt.token');
    assert.equal(badToken.status, 401);

    const me = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(me.status, 200);
    assert.equal(me.body.data.user.email, 'alice@example.com');
  });

  test('4. Carbon emission calculation & server-side factor enforcement', async () => {
    const factors = await request(app).get('/api/carbon/factors');
    assert.equal(factors.status, 200);
    assert.ok(factors.body.data.length >= 10);

    const calc = await request(app)
      .post('/api/carbon/calculate')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ category: 'electricity', activityType: 'grid_electricity', quantity: 10 });
    assert.equal(calc.status, 200);
    assert.ok(Math.abs(calc.body.data.co2Emission - 7.27) < 0.01);
    assert.equal(calc.body.data.factorVersion, 'CEA-v20');
  });

  test('5. Activity creation, points calculation, ownership & deletion', async () => {
    const createRes = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({
        category: 'transport',
        activityType: 'walking',
        quantity: 3.5,
        note: 'Walked to campus',
        co2Emission: 999,
        points: 5000,
      });
    assert.equal(createRes.status, 201);
    assert.equal(createRes.body.data.activity.co2Emission, 0);
    assert.ok(createRes.body.data.activity.avoidedCo2 > 0);
    assert.equal(createRes.body.data.reward.points, 15);
    walkActivityId = createRes.body.data.activity._id;

    // Bob cannot delete Alice's activity
    const bobDelete = await request(app)
      .delete(`/api/activities/${walkActivityId}`)
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(bobDelete.status, 404);

    // Log another activity for Bob
    const bobCar = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${bobToken}`)
      .send({ category: 'transport', activityType: 'car', quantity: 10 });
    assert.equal(bobCar.status, 201);
    assert.ok(Math.abs(bobCar.body.data.activity.co2Emission - 1.48) < 0.01);

    const del = await request(app)
      .delete(`/api/activities/${bobCar.body.data.activity._id}`)
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(del.status, 200);
  });

  test('6. Daily, weekly, monthly & category analytics', async () => {
    await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ category: 'food', activityType: 'vegetarian_meal', quantity: 2 });

    const daily = await request(app).get('/api/analytics/daily').set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(daily.status, 200);
    assert.equal(daily.body.data.series.length, 7);
    assert.ok(Math.abs(daily.body.data.total - 1.5) < 0.01);

    const weekly = await request(app).get('/api/analytics/weekly').set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(weekly.status, 200);

    const cats = await request(app).get('/api/analytics/categories').set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(cats.status, 200);
    const foodCat = cats.body.data.byCategory.find((c) => c.category === 'food');
    assert.ok(Math.abs(foodCat.co2 - 1.5) < 0.01);
  });

  test('7. Challenge completion & duplicate reward prevention', async () => {
    const list = await request(app).get('/api/challenges').set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(list.status, 200);
    const walkChallenge = list.body.data.find((c) => c.templateKey === 'daily_walk_3km');
    assert.ok(walkChallenge);

    const joined = await request(app)
      .post(`/api/challenges/${walkChallenge._id}/join`)
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(joined.status, 201);
    assert.equal(joined.body.data.canClaim, true);

    const claim1 = await request(app)
      .post(`/api/challenges/${walkChallenge._id}/claim`)
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(claim1.status, 200);
    assert.equal(claim1.body.data.reward.points, 20);

    // Duplicate claim rejected with 409
    const claim2 = await request(app)
      .post(`/api/challenges/${walkChallenge._id}/claim`)
      .set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(claim2.status, 409);
    assert.equal(claim2.body.error.code, 'ALREADY_CLAIMED');

    // Bob tries to join & claim without walking -> rejected with 400
    await request(app).post(`/api/challenges/${walkChallenge._id}/join`).set('Authorization', `Bearer ${bobToken}`);
    const bobClaim = await request(app)
      .post(`/api/challenges/${walkChallenge._id}/claim`)
      .set('Authorization', `Bearer ${bobToken}`);
    assert.equal(bobClaim.status, 400);
    assert.equal(bobClaim.body.error.code, 'NOT_COMPLETED');
  });

  test('8. Leaderboard ranking & privacy (no emails exposed)', async () => {
    const lb = await request(app).get('/api/leaderboard/global').set('Authorization', `Bearer ${aliceToken}`);
    assert.equal(lb.status, 200);
    assert.equal(lb.body.data.entries[0].name, 'Alice Green');
    assert.equal(lb.body.data.entries[0].email, undefined);
    assert.equal(lb.body.data.currentUser.rank, 1);
  });

  test('9. Invalid API requests return 400 with validation details', async () => {
    const bad = await request(app)
      .post('/api/activities')
      .set('Authorization', `Bearer ${aliceToken}`)
      .send({ category: 'invalid_cat', activityType: 'walking', quantity: -5 });
    assert.equal(bad.status, 400);
    assert.equal(bad.body.success, false);
  });
});
