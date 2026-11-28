/**
 * Gamification rules. All points are awarded on the server by pointsService
 * using these rules — the mobile app never sends point values.
 */

// Level thresholds (total points required to reach each level)
const LEVELS = [
  { level: 1, name: 'Seedling', minPoints: 0, icon: 'sprout' },
  { level: 2, name: 'Eco Explorer', minPoints: 200, icon: 'compass' },
  { level: 3, name: 'Green Warrior', minPoints: 600, icon: 'shield' },
  { level: 4, name: 'Earth Guardian', minPoints: 1500, icon: 'earth' },
  { level: 5, name: 'Planet Hero', minPoints: 3000, icon: 'crown' },
];

/**
 * Rewards for logging specific low-carbon activities.
 *   minQuantity: smallest quantity that qualifies (blocks "0.01 km" spam)
 *   dailyCap:    max times this reward can be earned per calendar day
 * The daily cap is enforced atomically via unique sourceIds (see pointsService).
 */
const ACTIVITY_REWARDS = {
  walking: { key: 'walk', points: 15, minQuantity: 1, dailyCap: 2, description: 'Walked instead of using a vehicle' },
  cycling: { key: 'cycle', points: 15, minQuantity: 1, dailyCap: 2, description: 'Cycled instead of using a vehicle' },
  bus: { key: 'public_transport', points: 5, minQuantity: 1, dailyCap: 2, description: 'Used public transport' },
  train: { key: 'public_transport', points: 5, minQuantity: 1, dailyCap: 2, description: 'Used public transport' },
  reusable_bottle: { key: 'reusable_bottle', points: 10, minQuantity: 1, dailyCap: 1, description: 'Used a reusable bottle' },
  vegetarian_meal: { key: 'veg_meal', points: 5, minQuantity: 1, dailyCap: 3, description: 'Chose a vegetarian meal' },
};

// Activities in these types count as "private vehicle" use for challenges
const PRIVATE_VEHICLE_TYPES = ['car', 'motorcycle'];

// How far back an activity may be dated (days). Prevents back-filling old periods.
const MAX_BACKDATE_DAYS = 7;

module.exports = { LEVELS, ACTIVITY_REWARDS, PRIVATE_VEHICLE_TYPES, MAX_BACKDATE_DAYS };
