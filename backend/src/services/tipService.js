const tips = require('../seed/tips.json');
const { dateKey } = require('../utils/dates');

/** Deterministic "tip of the day" – everyone sees the same tip on the same local day. */
function tipOfTheDay(date = new Date()) {
  const days = Math.floor(Date.parse(`${dateKey(date)}T00:00:00Z`) / 86400000);
  return { tip: tips[days % tips.length], index: days % tips.length };
}

module.exports = { tipOfTheDay };
