const mongoose = require('mongoose');

/**
 * A challenge INSTANCE for one period (one day or one ISO week).
 * Instances are generated from templates (src/seed/challenges.json) by
 * challengeService.ensureCurrentChallenges(), so there are always fresh
 * daily/weekly challenges without manual admin work.
 */
const challengeSchema = new mongoose.Schema(
  {
    templateKey: { type: String, required: true },
    title: { type: String, required: true },
    description: { type: String, required: true },
    type: { type: String, enum: ['daily', 'weekly'], required: true },
    icon: { type: String, default: 'flag' },
    // Rule evaluated against the user's Activity records (see challengeService)
    rule: {
      kind: {
        type: String, required: true,
        enum: ['distance', 'no_private_vehicle', 'activity_count', 'eco_activity_count', 'electricity_below'],
      },
      activityTypes: { type: [String], default: [] },
      category: { type: String, default: null },
    },
    target: { type: Number, required: true, min: 0 },
    unit: { type: String, default: '' },
    rewardPoints: { type: Number, required: true, min: 0 },
    startDate: { type: Date, required: true },
    endDate: { type: Date, required: true }, // exclusive
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

challengeSchema.index({ templateKey: 1, startDate: 1 }, { unique: true });
challengeSchema.index({ isActive: 1, startDate: 1, endDate: 1 });

challengeSchema.set('toJSON', { transform: (_d, ret) => { delete ret.__v; return ret; } });

module.exports = mongoose.model('Challenge', challengeSchema);
