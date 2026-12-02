const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const SALT_ROUNDS = 12;

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 50 },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    // not required: users who sign in with Google/Facebook have no password
    password: { type: String, select: false },
    role: { type: String, enum: ['user', 'admin'], default: 'user', index: true },
    provider: { type: String, enum: ['local', 'google', 'facebook'], default: 'local' },
    firebaseUid: { type: String, unique: true, sparse: true },
    avatar: { type: String },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

userSchema.index({ createdAt: -1 });

userSchema.pre('save', async function hashPassword(next) {
  if (!this.isModified('password') || !this.password) return next();
  this.password = await bcrypt.hash(this.password, SALT_ROUNDS);
  return next();
});

userSchema.methods.comparePassword = function comparePassword(plain) {
  if (!this.password) return Promise.resolve(false);
  return bcrypt.compare(plain, this.password);
};

userSchema.set('toJSON', {
  transform(doc, ret) {
    delete ret.password;
    delete ret.firebaseUid;
    delete ret.__v;
    return ret;
  },
});

module.exports = mongoose.model('User', userSchema);
