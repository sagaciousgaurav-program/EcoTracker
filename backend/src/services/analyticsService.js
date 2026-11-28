/**
 * Analytics built with MongoDB aggregation pipelines.
 * Grouping uses $dateToString / $dateTrunc with the APP_TIMEZONE so buckets
 * align with the user's local days, weeks (Monday start) and months.
 * Empty buckets are zero-filled so charts always have a continuous x-axis.
 */
const { Activity } = require('../models');
const { env } = require('../config/env');
const { startOfDay, startOfWeek, startOfMonth, addDays, dateKey, zonedParts } = require('../utils/dates');
const { round } = require('./carbonService');

const CATEGORIES = ['transport', 'electricity', 'food', 'lifestyle'];
const emptyCats = () => Object.fromEntries(CATEGORIES.map((c) => [c, 0]));

function trend(current, previous) {
  if (!previous) return { changePct: null, direction: current > 0 ? 'up' : 'flat' };
  const pct = round(((current - previous) / previous) * 100, 1);
  return { changePct: pct, direction: pct < 0 ? 'down' : pct > 0 ? 'up' : 'flat' };
}

async function bucketed(userId, from, bucketExpr) {
  return Activity.aggregate([
    { $match: { userId, occurredAt: { $gte: from } } },
    {
      $group: {
        _id: { bucket: bucketExpr, category: '$category' },
        co2: { $sum: '$co2Emission' },
        avoided: { $sum: '$avoidedCo2' },
        count: { $sum: 1 },
      },
    },
  ]);
}

function fold(rows, keys, keyOf) {
  const map = new Map(keys.map((k) => [k, { key: k, co2: 0, avoided: 0, count: 0, byCategory: emptyCats() }]));
  for (const r of rows) {
    const b = map.get(keyOf(r._id.bucket));
    if (!b) continue;
    b.co2 += r.co2;
    b.avoided += r.avoided;
    b.count += r.count;
    b.byCategory[r._id.category] = round((b.byCategory[r._id.category] || 0) + r.co2);
  }
  return [...map.values()].map((b) => ({ ...b, co2: round(b.co2), avoided: round(b.avoided) }));
}

/** Last N days (default 7), one bucket per local day. */
async function daily(userId, days = 7) {
  const today = startOfDay();
  const from = addDays(today, -(days - 1));
  const keys = Array.from({ length: days }, (_, i) => dateKey(addDays(from, i)));
  const rows = await bucketed(userId, from, {
    $dateToString: { format: '%Y-%m-%d', date: '$occurredAt', timezone: env.timezone },
  });
  const series = fold(rows, keys, (k) => k).map((b) => {
    const d = new Date(`${b.key}T12:00:00Z`);
    return { ...b, label: d.toLocaleDateString('en-US', { weekday: 'short', timeZone: 'UTC' }), date: b.key };
  });
  const total = round(series.reduce((s, b) => s + b.co2, 0));
  const half = Math.floor(days / 2);
  const recent = series.slice(-half).reduce((s, b) => s + b.co2, 0);
  const earlier = series.slice(0, half).reduce((s, b) => s + b.co2, 0);
  return { series, total, average: round(total / days), trend: trend(recent, earlier) };
}

/** Last N weeks (default 8), Monday-start weeks. */
async function weekly(userId, weeks = 8) {
  const thisWeek = startOfWeek();
  const from = addDays(thisWeek, -7 * (weeks - 1));
  const keys = Array.from({ length: weeks }, (_, i) => dateKey(addDays(from, 7 * i)));
  const rows = await bucketed(userId, from, {
    $dateTrunc: { date: '$occurredAt', unit: 'week', startOfWeek: 'monday', timezone: env.timezone },
  });
  const series = fold(rows, keys, (d) => dateKey(d)).map((b) => {
    const [, m, dd] = b.key.split('-');
    return { ...b, label: `${dd}/${m}`, weekStart: b.key };
  });
  const total = round(series.reduce((s, b) => s + b.co2, 0));
  const cur = series[series.length - 1];
  const prev = series[series.length - 2];
  return {
    series, total, average: round(total / weeks),
    thisWeek: cur ? cur.co2 : 0, lastWeek: prev ? prev.co2 : 0,
    trend: trend(cur ? cur.co2 : 0, prev ? prev.co2 : 0),
  };
}

/** Last N months (default 6). */
async function monthly(userId, months = 6) {
  const p = zonedParts(new Date());
  const keys = [];
  for (let i = months - 1; i >= 0; i -= 1) {
    const d = new Date(Date.UTC(p.year, p.month - 1 - i, 1));
    keys.push(`${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, '0')}`);
  }
  const [fy, fm] = keys[0].split('-').map(Number);
  const from = startOfMonth(new Date(Date.UTC(fy, fm - 1, 15)));
  const rows = await bucketed(userId, from, {
    $dateToString: { format: '%Y-%m', date: '$occurredAt', timezone: env.timezone },
  });
  const series = fold(rows, keys, (k) => k).map((b) => {
    const [y, m] = b.key.split('-').map(Number);
    return { ...b, label: new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString('en-US', { month: 'short', timeZone: 'UTC' }), month: b.key };
  });
  const total = round(series.reduce((s, b) => s + b.co2, 0));
  const cur = series[series.length - 1];
  const prev = series[series.length - 2];
  return {
    series, total, average: round(total / months),
    thisMonth: cur ? cur.co2 : 0, lastMonth: prev ? prev.co2 : 0,
    trend: trend(cur ? cur.co2 : 0, prev ? prev.co2 : 0),
  };
}

const PERIOD_START = {
  week: () => startOfWeek(),
  month: () => startOfMonth(),
  year: () => addDays(startOfDay(), -365),
  all: () => new Date(0),
};

/** Category distribution + top activity types for a period. */
async function categories(userId, period = 'month') {
  const from = (PERIOD_START[period] || PERIOD_START.month)();
  const [facet] = await Activity.aggregate([
    { $match: { userId, occurredAt: { $gte: from } } },
    {
      $facet: {
        byCategory: [{ $group: { _id: '$category', co2: { $sum: '$co2Emission' }, count: { $sum: 1 } } }],
        byType: [
          { $group: { _id: { category: '$category', type: '$activityType' }, co2: { $sum: '$co2Emission' }, quantity: { $sum: '$quantity' }, unit: { $first: '$unit' }, count: { $sum: 1 } } },
          { $sort: { co2: -1 } },
        ],
        totals: [{ $group: { _id: null, co2: { $sum: '$co2Emission' }, avoided: { $sum: '$avoidedCo2' }, count: { $sum: 1 }, eco: { $sum: { $cond: ['$isLowCarbon', 1, 0] } } } }],
      },
    },
  ]);
  const totals = facet.totals[0] || { co2: 0, avoided: 0, count: 0, eco: 0 };
  const byCategory = CATEGORIES.map((c) => {
    const row = facet.byCategory.find((r) => r._id === c);
    const co2 = round(row ? row.co2 : 0);
    return { category: c, co2, count: row ? row.count : 0, percent: totals.co2 ? round((co2 / totals.co2) * 100, 1) : 0 };
  });
  return {
    period,
    from,
    totalCo2: round(totals.co2),
    totalAvoided: round(totals.avoided),
    activityCount: totals.count,
    ecoActivityCount: totals.eco,
    byCategory,
    byType: facet.byType.map((t) => ({
      category: t._id.category, activityType: t._id.type, co2: round(t.co2), quantity: round(t.quantity, 2), unit: t.unit, count: t.count,
    })),
  };
}

module.exports = { daily, weekly, monthly, categories, CATEGORIES };
