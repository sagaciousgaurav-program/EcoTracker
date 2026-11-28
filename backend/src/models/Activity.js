const mongoose = require('mongoose');

const activitySchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food', 'lifestyle'] },
    activityType: { type: String, required: true },
    quantity: { type: Number, required: true, min: 0 },
    unit: { type: String, required: true },
    // Snapshot of the factor used at calculation time (so history stays
    // reproducible even if factors are later updated).
    emissionFactor: { type: Number, required: true, min: 0 },
    factorKey: { type: String, required: true },
    factorVersion: { type: String, required: true },
    scope: { type: String, enum: ['direct', 'lifecycle'], required: true },
    co2Emission: { type: Number, required: true, min: 0 }, // kg CO2e, computed on the server
    // Estimated emissions avoided vs. a documented baseline (0 when no baseline applies)
    avoidedCo2: { type: Number, default: 0, min: 0 },
    isLowCarbon: { type: Boolean, default: false },
    note: { type: String, trim: true, maxlength: 200, default: '' },
    // When the activity happened (may be back-dated up to 7 days). Used for analytics.
    occurredAt: { type: Date, required: true, default: Date.now },
  },
  { timestamps: true }
);

activitySchema.index({ userId: 1, occurredAt: -1 });
activitySchema.index({ userId: 1, category: 1, occurredAt: -1 });

activitySchema.set('toJSON', {
  transform: (_d, ret) => { delete ret.__v; return ret; },
});

module.exports = mongoose.model('Activity', activitySchema);
