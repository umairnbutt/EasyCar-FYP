/**
 * User Model (used by Auth + Users modules)
 * - Password hashing with bcryptjs
 * - Password comparison method
 * - Password excluded from JSON serialization
 * - Supports local + OAuth (Google/Facebook) authentication
 * - Dual-role support: user (customer) / workshop (owner) / admin
 */
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Name is required'],
      trim: true,
      maxlength: [50, 'Name cannot exceed 50 characters'],
    },
    email: {
      type: String,
      required: [true, 'Email is required'],
      unique: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    phone: {
      type: String,
      trim: true,
      default: '',
    },
    password: {
      type: String,
      minlength: [6, 'Password must be at least 6 characters'],
      select: false, // Never return password by default
      // Password is required only for local auth — validated in controller
    },
    // OAuth provider fields
    provider: {
      type: String,
      enum: ['local', 'google', 'facebook'],
      default: 'local',
    },
    providerId: {
      type: String,
      default: null,
    },
    avatar: {
      type: String,
      default: '',
    },
    role: {
      type: String,
      enum: ['user', 'workshop', 'admin'],
      default: 'user',
    },
    // Workshop reference — set when workshop owner completes setup
    workshopId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Workshop',
      default: null,
    },
    // Timestamp when role was selected after signup (null = needs role selection)
    roleSelectedAt: {
      type: Date,
      default: null,
    },
    car: {
      make: { type: String, default: '' },
      model: { type: String, default: '' },
      year: { type: String, default: '' },
    },
    isActive: {
      type: Boolean,
      default: true,
    },
    expoPushToken: {
      type: String,
      default: null,
    },
    notificationPreferences: {
      bookings: { type: Boolean, default: true },
      workshop: { type: Boolean, default: true },
      ai: { type: Boolean, default: true },
      diagnostics: { type: Boolean, default: true },
      promotional: { type: Boolean, default: true },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
    toObject: {
      transform(doc, ret) {
        delete ret.password;
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Pre-save: Hash password before saving (only for local auth)
userSchema.pre('save', async function () {
  // Only hash if password has been modified and exists
  if (!this.isModified('password') || !this.password) return;

  const salt = await bcrypt.genSalt(12);
  this.password = await bcrypt.hash(this.password, salt);
});

// Instance method: Compare candidate password with hashed password
userSchema.methods.comparePassword = async function (candidatePassword) {
  if (!this.password) return false;
  return await bcrypt.compare(candidatePassword, this.password);
};

const User = mongoose.model('User', userSchema);

module.exports = User;
