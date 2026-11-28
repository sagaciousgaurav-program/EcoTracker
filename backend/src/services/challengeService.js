/**
 * Challenges.
 * - Instances for the current day / week are generated from templates
 *   (src/seed/challenges.json) on demand via ensureCurrentChallenges().
 * - Progress is ALWAYS computed on the server from the user's Activity
 *   records inside the challenge window – the client can't report progress.
 * - Claiming is idempotent: the reward is a PointsTransaction with
 *   sourceId = challengeId, protected by a unique index.
 */
const { Challenge, UserChallenge, Activity } = require('../models');
const templates = require('../seed/challenges.json');
const { PRIVATE_VEHICLE_TYPES } = require('../config/gamification');
const { startOfDay, startOfWeek, addDays } = require('../utils/dates');
const ApiError = require('../utils/ApiError');
const pointsService = require('./pointsService');
const achievementService = require('./achievementService');

const CLAIM_GRACE_MS = 48 * 60 * 60 * 1000; // can still claim up to 48h after a challenge ends
const round = (n) => Math.round(n * 100) / 100;

function periodFor(type, now) {
  if (type === 'daily') {
    const start = startOfDay(now);
    return { startDate: start, endDate: addDays(start, 1) };
  }
  const start = startOfWeek(now);
  return { startDate: start, endDate: addDays(start, 7) };
}

/** Idempotently create challenge instances for the current day and week. */
async function ensureCurrentChallenges(now = new Date(), { force = false } = {}) {
  if (!force) {
    const day = periodFor('daily', now).startDate;
    const week = periodFor('weekly', now).startDate;
    const [d, w] = await Promise.all([
      Challenge.countDocuments({ type: 'daily', startDate: day }),
      Challenge.countDocuments({ type: 'weekly', startDate: week }),
    ]);
    const expectedD = templates.filter((t) => t.type === 'daily').length;
    const expectedW = templates.filter((t) => t.type === 'weekly').length;
    if (d >= expectedD && w >= expectedW) return;
  }
  for (const t of templates) {
    const { startDate, endDate } = periodFor(t.type, now);
    try {
      // eslint-disable-next-line no-await-in-loop
      await Challenge.updateOne(
        { templateKey: t.templateKey, startDate },
        { $setOnInsert: { ...t, startDate, endDate, isActive: true } },
        { upsert: true }
      );
    } catch (err) {
      if (err.code !== 11000) throw err; // concurrent upsert – safe to ignore
    }
  }
}

/** Evaluate one challenge against an in-memory list of the user's activities. */
function evaluateChallenge(challenge, activities, now = new Date()) {
  const windowEnd = new Date(Math.min(challenge.endDate.getTime(), now.getTime() + 1));
  const inWindow = activities.filter((a) => a.occurredAt >= challenge.startDate && a.occurredAt < windowEnd);
  const types = challenge.rule.activityTypes || [];
  const ofTypes = types.length ? inWindow.filter((a) => types.includes(a.activityType)) : inWindow;
  const target = challenge.target;

  switch (challenge.rule.kind) {
    case 'distance': {
      const km = round(ofTypes.reduce((s, a) => s + a.quantity, 0));
      return { progress: km, target, met: km >= target, failed: false, display: `${km} / ${target} ${challenge.unit}` };
    }
    case 'activity_count': {
      const n = ofTypes.length;
      return { progress: n, target, met: n >= target, failed: false, display: `${n} / ${target} ${challenge.unit}` };
    }
    case 'eco_activity_count': {
      const n = inWindow.filter((a) => a.isLowCarbon).length;
      return { progress: n, target, met: n >= target, failed: false, display: `${n} / ${target} ${challenge.unit}` };
    }
    case 'no_private_vehicle': {
      const usedPrivate = inWindow.some((a) => PRIVATE_VEHICLE_TYPES.includes(a.activityType));
      const greenTrips = ofTypes.length;
      if (usedPrivate) {
        return { progress: 0, target, met: false, failed: true, display: 'Private vehicle trip logged – challenge failed' };
      }
      return {
        progress: Math.min(greenTrips, target), target, met: greenTrips >= target, failed: false,
        display: greenTrips ? `${greenTrips} green trip(s), no private vehicle` : 'Log a walk, cycle, bus or train trip',
      };
    }
    case 'electricity_below': {
      const logs = ofTypes;
      const kwh = round(logs.reduce((s, a) => s + a.quantity, 0));
      const failed = kwh > target;
      return {
        progress: kwh, target, met: logs.length > 0 && !failed, failed,
        display: logs.length ? `${kwh} kWh used (limit ${target} kWh)` : 'Log today\'s electricity use',
      };
    }
    default:
      return { progress: 0, target, met: false, failed: false, display: '' };
  }
}

async function activitiesFor(userId, from) {
  return Activity.find({ userId, occurredAt: { $gte: from } })
    .select('activityType category quantity isLowCarbon occurredAt')
    .lean();
}

function toView(challenge, participation, evaluation, now) {
  const isOpen = now >= challenge.startDate && now < challenge.endDate;
  let status = 'not_joined';
  if (participation) status = participation.status;
  if (participation && status === 'joined' && evaluation.met) status = 'completed';
  if (status !== 'claimed' && evaluation.failed) status = participation ? 'failed' : status;
  const canClaim = Boolean(participation) && participation.status !== 'claimed' && evaluation.met
    && now.getTime() < challenge.endDate.getTime() + CLAIM_GRACE_MS;
  return {
    ...challenge,
    status,
    isOpen,
    joined: Boolean(participation),
    joinedAt: participation ? participation.createdAt : null,
    claimedAt: participation ? participation.claimedAt : null,
    progress: evaluation.progress,
    progressRatio: challenge.rule.kind === 'electricity_below'
      ? (evaluation.met ? 1 : 0)
      : Math.min(1, evaluation.progress / (challenge.target || 1)),
    progressText: evaluation.display,
    canClaim,
  };
}

/** Persist "completed" status lazily so history reflects reality. */
async function syncCompletion(participation, evaluation) {
  if (participation && participation.status === 'joined' && evaluation.met) {
    await UserChallenge.updateOne(
      { _id: participation._id, status: 'joined' },
      { $set: { status: 'completed', completedAt: new Date(), progress: evaluation.progress } }
    );
  } else if (participation && participation.status !== 'claimed' && participation.progress !== evaluation.progress) {
    await UserChallenge.updateOne({ _id: participation._id }, { $set: { progress: evaluation.progress } });
  }
}

/** Active challenges (current day + week) with the user's progress. */
async function listActive(userId, { type } = {}) {
  const now = new Date();
  await ensureCurrentChallenges(now);
  const filter = { isActive: true, startDate: { $lte: now }, endDate: { $gt: now } };
  if (type) filter.type = type;
  const challenges = await Challenge.find(filter).sort({ type: 1, rewardPoints: 1, title: 1 }).lean();
  if (!challenges.length) return [];

  const earliest = new Date(Math.min(...challenges.map((c) => c.startDate.getTime())));
  const [activities, participations] = await Promise.all([
    activitiesFor(userId, earliest),
    UserChallenge.find({ userId, challengeId: { $in: challenges.map((c) => c._id) } }).lean(),
  ]);
  const pMap = new Map(participations.map((p) => [p.challengeId.toString(), p]));

  const views = [];
  for (const c of challenges) {
    const p = pMap.get(c._id.toString());
    const ev = evaluateChallenge(c, activities, now);
    // eslint-disable-next-line no-await-in-loop
    await syncCompletion(p, ev);
    views.push(toView(c, p, ev, now));
  }
  return views;
}

async function getOne(userId, challengeId) {
  const challenge = await Challenge.findById(challengeId).lean();
  if (!challenge) throw ApiError.notFound('Challenge not found');
  const now = new Date();
  const [activities, p] = await Promise.all([
    activitiesFor(userId, challenge.startDate),
    UserChallenge.findOne({ userId, challengeId }).lean(),
  ]);
  const ev = evaluateChallenge(challenge, activities, now);
  await syncCompletion(p, ev);
  return toView(challenge, p, ev, now);
}

async function join(userId, challengeId) {
  const challenge = await Challenge.findById(challengeId).lean();
  if (!challenge || !challenge.isActive) throw ApiError.notFound('Challenge not found');
  const now = new Date();
  if (now < challenge.startDate || now >= challenge.endDate) {
    throw ApiError.badRequest('This challenge is not currently open');
  }
  try {
    await UserChallenge.create({ userId, challengeId });
  } catch (err) {
    if (err.code === 11000) throw ApiError.conflict('You have already joined this challenge', 'ALREADY_JOINED');
    throw err;
  }
  return getOne(userId, challengeId);
}

async function claim(userId, challengeId) {
  const challenge = await Challenge.findById(challengeId).lean();
  if (!challenge) throw ApiError.notFound('Challenge not found');
  const participation = await UserChallenge.findOne({ userId, challengeId });
  if (!participation) throw ApiError.badRequest('Join the challenge before claiming its reward');
  if (participation.status === 'claimed') throw ApiError.conflict('Reward already claimed', 'ALREADY_CLAIMED');

  const now = new Date();
  if (now.getTime() >= challenge.endDate.getTime() + CLAIM_GRACE_MS) {
    throw ApiError.badRequest('The claim period for this challenge has ended');
  }

  // Re-validate from activity records at claim time
  const activities = await activitiesFor(userId, challenge.startDate);
  const ev = evaluateChallenge(challenge, activities, now);
  if (!ev.met) {
    throw new ApiError(400, `Challenge not completed yet (${ev.display})`, 'NOT_COMPLETED');
  }

  // Unique {userId, source:'challenge', sourceId:challengeId} => awarded at most once
  const reward = await pointsService.award({
    userId,
    points: challenge.rewardPoints,
    source: 'challenge',
    sourceId: challenge._id.toString(),
    description: `Completed ${challenge.type} challenge: ${challenge.title}`,
  });
  if (!reward) throw ApiError.conflict('Reward already claimed', 'ALREADY_CLAIMED');

  await UserChallenge.updateOne(
    { _id: participation._id },
    { $set: { status: 'claimed', claimedAt: now, completedAt: participation.completedAt || now, progress: ev.progress } }
  );
  const newAchievements = await achievementService.evaluate(userId);

  return {
    challenge: await getOne(userId, challengeId),
    reward: {
      points: challenge.rewardPoints,
      totalPoints: reward.totalPoints,
      level: reward.level,
      levelName: reward.levelName,
      levelUp: reward.levelUp,
    },
    newAchievements,
  };
}

/** Past participations (most recent first). */
async function history(userId, { limit = 30 } = {}) {
  const items = await UserChallenge.find({ userId })
    .sort({ createdAt: -1 })
    .limit(limit)
    .populate('challengeId', 'title type rewardPoints startDate endDate icon target unit')
    .lean();
  const now = new Date();
  return items
    .filter((i) => i.challengeId)
    .map((i) => ({
      _id: i._id,
      challenge: i.challengeId,
      status: i.status === 'joined' && i.challengeId.endDate <= now ? 'expired' : i.status,
      progress: i.progress,
      joinedAt: i.createdAt,
      completedAt: i.completedAt,
      claimedAt: i.claimedAt,
    }));
}

module.exports = { ensureCurrentChallenges, evaluateChallenge, listActive, getOne, join, claim, history };
