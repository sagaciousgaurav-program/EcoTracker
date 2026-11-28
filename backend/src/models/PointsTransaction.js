const mongoose = require('mongoose');

/**
 * Append-only ledger of every point change. User.totalPoints is a cached sum.
 *
 * Duplicate-award protection: the unique index on {userId, source, sourceId}
 * means the SAME reward can only ever be inserted once, even if two requests
 * race each other. pointsService catches the duplicate-key error (E11000).
 *
 *   source = 'challenge'  sourceId = <challengeId>
 *   source = 'activity'   sourceId = '<rewardKey>:<YYYY-MM-DD>:<slot>'  (slot enforces daily caps)
 *   source = 'reversal'   sourceId = <original transaction id>
 */
const pointsTransactionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    points: { type: Number, required: true }, // negative for reversals
    source: { type: String, required: true, enum: ['activity', 'challenge', 'reversal', 'bonus'] },
    sourceId: { type: String, required: true },
    refId: { type: mongoose.Schema.Types.ObjectId, default: null }, // related Activity, if any
    description: { type: String, required: true, maxlength: 200 },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

pointsTransactionSchema.index({ userId: 1, source: 1, sourceId: 1 }, { unique: true });
pointsTransactionSchema.index({ userId: 1, createdAt: -1 });
pointsTransactionSchema.index({ createdAt: -1 }); // weekly leaderboard
pointsTransactionSchema.index({ refId: 1 });

pointsTransactionSchema.set('toJSON', { transform: (_d, ret) => { delete ret.__v; return ret; } });

module.exports = mongoose.model('PointsTransaction', pointsTransactionSchema);
