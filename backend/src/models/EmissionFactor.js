const mongoose = require('mongoose');

/**
 * Emission factors are DATA, not code: they are seeded from
 * src/seed/emissionFactors.json and can be edited in MongoDB Compass
 * (or re-seeded) without redeploying the app.
 */
const emissionFactorSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true }, // e.g. "transport.car"
    category: { type: String, required: true, enum: ['transport', 'electricity', 'food', 'lifestyle'] },
    activityType: { type: String, required: true }, // e.g. "car"
    label: { type: String, required: true },
    description: { type: String, default: '' },
    unit: { type: String, required: true }, // km, kWh, meal, litre, bottle, kg
    factor: { type: Number, required: true, min: 0 }, // kg CO2e per unit
    scope: { type: String, enum: ['direct', 'lifecycle'], required: true },
    region: { type: String, required: true },
    source: { type: String, required: true },
    sourceUrl: { type: String, default: '' },
    year: { type: Number },
    assumptions: { type: String, default: '' },
    version: { type: String, required: true },
    // Optional baseline for an "estimated avoided emissions" figure
    baselineKey: { type: String, default: null },
    baselineDescription: { type: String, default: '' },
    isLowCarbon: { type: Boolean, default: false }, // counts as an "eco-friendly" activity
    maxPerEntry: { type: Number, required: true, min: 0 }, // sanity limit to block absurd inputs
    icon: { type: String, default: 'leaf' },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

emissionFactorSchema.index({ category: 1, activityType: 1 }, { unique: true });

emissionFactorSchema.set('toJSON', {
  transform: (_d, ret) => { delete ret.__v; return ret; },
});

module.exports = mongoose.model('EmissionFactor', emissionFactorSchema);
