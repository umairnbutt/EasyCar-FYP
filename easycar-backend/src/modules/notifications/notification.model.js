/**
 * Notification Model — Enhanced for dual-role platform
 */
const mongoose = require('mongoose');

const notificationSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Notification title is required'],
      trim: true,
    },
    message: {
      type: String,
      required: [true, 'Notification message is required'],
    },
    type: {
      type: String,
      enum: ['booking', 'diagnostic', 'maintenance', 'workshop', 'vehicle', 'system', 'promotion', 'ai_alert', 'payment', 'customization'],
      default: 'system',
    },
    severity: {
      type: String,
      enum: ['info', 'warning', 'critical', 'success'],
      default: 'info',
    },
    icon: {
      type: String,
      default: 'notifications-outline',
    },
    read: {
      type: Boolean,
      default: false,
    },
    // Reference to related entity
    relatedEntityId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    relatedEntityType: {
      type: String,
      enum: ['booking', 'workshop', 'vehicle', 'diagnostic', 'customization', null],
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.__v; return ret; } },
  }
);

notificationSchema.index({ userId: 1, createdAt: -1 });
notificationSchema.index({ userId: 1, read: 1 });

const Notification = mongoose.model('Notification', notificationSchema);

module.exports = Notification;
