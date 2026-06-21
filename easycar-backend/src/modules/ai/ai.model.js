/**
 * AI Chat Model — Extended with context awareness
 */
const mongoose = require('mongoose');

const messageSchema = new mongoose.Schema({
  role: {
    type: String,
    enum: ['user', 'assistant'],
    required: true,
  },
  content: {
    type: String,
    required: true,
  },
  contextUsed: {
    type: Boolean,
    default: false,
  },
  usedMLData: {
    type: Boolean,
    default: false,
  },
  intent: {
    type: String,
    enum: ['dtc_query', 'live_data', 'risk_query', 'general_automotive', 'greeting', 'unknown'],
    default: 'unknown',
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

const aiChatSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    sessionId: {
      type: String,
      default: () => `session_${Date.now()}`,
    },
    messages: [messageSchema],
    // Vehicle context snapshot
    vehicleContext: {
      vehicleId: { type: mongoose.Schema.Types.ObjectId, ref: 'Vehicle' },
      rpm: Number,
      engineTemp: Number,
      fuelLevel: Number,
      speed: Number,
      riskLevel: String,
      predictedFailure: String,
      healthScore: Number,
      activeDTCs: [String],
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    timestamps: true,
    toJSON: { transform: (doc, ret) => { delete ret.__v; return ret; } },
  }
);

const AIChat = mongoose.model('AIChat', aiChatSchema);

module.exports = AIChat;
