const { LEVELS } = require('../config/gamification');

/** Returns level details and progress towards the next level for a points total. */
function getLevelInfo(points = 0) {
  let current = LEVELS[0];
  for (const lvl of LEVELS) if (points >= lvl.minPoints) current = lvl;
  const next = LEVELS.find((l) => l.level === current.level + 1) || null;
  const span = next ? next.minPoints - current.minPoints : 1;
  const progress = next ? Math.min(1, (points - current.minPoints) / span) : 1;
  return {
    level: current.level,
    name: current.name,
    icon: current.icon,
    minPoints: current.minPoints,
    nextLevel: next ? { level: next.level, name: next.name, minPoints: next.minPoints } : null,
    pointsToNext: next ? Math.max(0, next.minPoints - points) : 0,
    progress: Math.round(progress * 1000) / 1000,
  };
}

const levelName = (level) => (LEVELS.find((l) => l.level === level) || LEVELS[0]).name;

module.exports = { getLevelInfo, levelName, LEVELS };
