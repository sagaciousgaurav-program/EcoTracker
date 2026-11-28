const mongoose = require('mongoose');

const userChallengeSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    challengeId: { type: mongoose.Schema.Types.ObjectId, ref: 'Challenge', required: true },
    progress: { type: Number, default: 0, min: 0 }, // last computed progress (cached)
    status: { type: String, enum: ['joined', 'completed', 'claimed'], default: 'joined' },
    completedAt: { type: Date, default: null },
    claimedAt: { type: Date, default: null },
  },
  { timestamps: true }
);

// One participation record per user per challenge
userChallengeSchema.index({ userId: 1, challengeId: 1 }, { unique: true });
userChallengeSchema.index({ userId: 1, status: 1 });

userChallengeSchema.set('toJSON', { transform: (_d, ret) => { delete ret.__v; return ret; } });

module.exports = mongoose.model('UserChallenge', userChallengeSchema);
