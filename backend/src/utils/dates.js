/**
 * Timezone-aware date helpers (no external dependency).
 * "Today", "this week" (Monday-start) and "this month" are computed in
 * APP_TIMEZONE so that a user in India sees day boundaries at local midnight.
 */
const { env } = require('../config/env');

const DAY_MS = 24 * 60 * 60 * 1000;

function zonedParts(date, tz = env.timezone) {
  const fmt = new Intl.DateTimeFormat('en-US', {
    timeZone: tz, hourCycle: 'h23',
    year: 'numeric', month: '2-digit', day: '2-digit',
    hour: '2-digit', minute: '2-digit', second: '2-digit', weekday: 'short',
  });
  const p = {};
  for (const { type, value } of fmt.formatToParts(date)) p[type] = value;
  return {
    year: +p.year, month: +p.month, day: +p.day,
    hour: +p.hour, minute: +p.minute, second: +p.second, weekday: p.weekday,
  };
}

/** Offset (ms) of tz relative to UTC at a given instant. */
function tzOffset(date, tz = env.timezone) {
  const p = zonedParts(date, tz);
  const asUtc = Date.UTC(p.year, p.month - 1, p.day, p.hour, p.minute, p.second);
  return asUtc - Math.floor(date.getTime() / 1000) * 1000;
}

/** UTC instant corresponding to local midnight of Y-M-D in tz. */
function zonedMidnight(year, month, day, tz = env.timezone) {
  const guess = new Date(Date.UTC(year, month - 1, day));
  const offset = tzOffset(guess, tz);
  const result = new Date(guess.getTime() - offset);
  // Correct once in case a DST transition happened between guess and result.
  const offset2 = tzOffset(result, tz);
  return offset2 === offset ? result : new Date(guess.getTime() - offset2);
}

function startOfDay(date = new Date(), tz = env.timezone) {
  const p = zonedParts(date, tz);
  return zonedMidnight(p.year, p.month, p.day, tz);
}

function addDays(date, n) {
  // Add calendar days in tz by moving to midday first to stay DST-safe.
  const p = zonedParts(new Date(date.getTime() + 12 * 3600 * 1000));
  const base = new Date(Date.UTC(p.year, p.month - 1, p.day + n));
  return zonedMidnight(base.getUTCFullYear(), base.getUTCMonth() + 1, base.getUTCDate());
}

const WEEKDAY_INDEX = { Mon: 0, Tue: 1, Wed: 2, Thu: 3, Fri: 4, Sat: 5, Sun: 6 };

function startOfWeek(date = new Date(), tz = env.timezone) {
  const p = zonedParts(date, tz);
  const start = startOfDay(date, tz);
  return addDays(start, -WEEKDAY_INDEX[p.weekday]);
}

function startOfMonth(date = new Date(), tz = env.timezone) {
  const p = zonedParts(date, tz);
  return zonedMidnight(p.year, p.month, 1, tz);
}

function startOfNextMonth(date = new Date(), tz = env.timezone) {
  const p = zonedParts(date, tz);
  return p.month === 12 ? zonedMidnight(p.year + 1, 1, 1, tz) : zonedMidnight(p.year, p.month + 1, 1, tz);
}

/** 'YYYY-MM-DD' in tz. */
function dateKey(date = new Date(), tz = env.timezone) {
  const p = zonedParts(date, tz);
  return `${p.year}-${String(p.month).padStart(2, '0')}-${String(p.day).padStart(2, '0')}`;
}

module.exports = {
  DAY_MS, zonedParts, startOfDay, addDays, startOfWeek, startOfMonth, startOfNextMonth, dateKey,
};
