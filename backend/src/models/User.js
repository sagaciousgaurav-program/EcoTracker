const mongoose = require('mongoose');

const AVATARS = ['leaf', 'tree', 'sun', 'earth', 'flower', 'mountain', 'wave', 'bike', 'recycle', 'bee'];

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, minlength: 2, maxlength: 60 },
    email: {
      type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254,
      match: [/^\S+@\S+\.\S+$/, 'Invalid email'],
    },
    // select:false => never returned unless explicitly requested with .select('+passwordHash')
    passwordHash: { type: String, required: true, select: false },
    avatar: { type: String, enum: AVATARS, default: 'leaf' },
    bio: { type: String, trim: true, maxlength: 160, default: '' },
    // Daily emission budget used for the dashboard "daily goal" ring (kg CO2e/day)
    dailyGoalKg: { type: Number, min: 1, max: 100, default: 5 },
    // Denormalised totals maintained ONLY by pointsService (sum of PointsTransactions)
    totalPoints: { type: Number, default: 0, min: 0 },
    level: { type: Number, default: 1, min: 1, max: 5 },
  },
  { timestamps: true }
);

userSchema.index({ totalPoints: -1, createdAt: 1 }); // leaderboard

userSchema.set('toJSON', {
  transform: (_doc, ret) => {
    delete ret.passwordHash;
    delete ret.__v;
    return ret;
  },
});

const User = mongoose.model('User', userSchema);
User.AVATARS = AVATARS;
module.exports = User;
