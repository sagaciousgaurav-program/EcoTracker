const mongoose = require('mongoose');

const achievementSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    icon: { type: String, default: 'trophy' },
    // For points-based badges; 0 for badges unlocked by other criteria
    pointsRequired: { type: Number, default: 0, min: 0 },
    criteria: {
      kind: {
        type: String, required: true,
        enum: ['activity_count', 'eco_activity_count', 'distance_total', 'type_count',
          'points_total', 'challenges_claimed', 'streak_days'],
      },
      value: { type: Number, required: true, min: 1 },
      activityTypes: { type: [String], default: [] },
    },
    sortOrder: { type: Number, default: 0 },
  },
  { timestamps: true }
);

achievementSchema.set('toJSON', { transform: (_d, ret) => { delete ret.__v; return ret; } });

module.exports = mongoose.model('Achievement', achievementSchema);
