/**
 * Customization Project Model — AI Vehicle Customization Studio
 * Stores user customization projects with original/generated images,
 * prompts, modifications, and workshop quote integration.
 */
const mongoose = require('mongoose');

const generatedImageSchema = new mongoose.Schema({
  url: { type: String, required: true },
  publicId: { type: String, default: null },
  prompt: { type: String, default: '' },
  provider: { type: String, enum: ['pollinations', 'openai', 'huggingface', 'stability'], default: 'pollinations' },
  generatedAt: { type: Date, default: Date.now },
}, { _id: true });

const modificationSchema = new mongoose.Schema({
  category: {
    type: String,
    enum: ['exterior', 'interior', 'performance'],
    required: true,
  },
  type: {
    type: String,
    required: true,
    trim: true,
  },
  description: {
    type: String,
    required: true,
    trim: true,
  },
  estimatedCost: {
    type: Number,
    default: 0,
  },
}, { _id: true });

const quoteRequestSchema = new mongoose.Schema({
  workshopId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Workshop',
  },
  workshopName: { type: String, default: '' },
  status: {
    type: String,
    enum: ['pending', 'quoted', 'accepted', 'rejected'],
    default: 'pending',
  },
  estimatedCost: { type: Number, default: 0 },
  estimatedTime: { type: String, default: '' },
  workshopNotes: { type: String, default: '' },
  customerNotes: { type: String, default: '' },
  requestedAt: { type: Date, default: Date.now },
  respondedAt: { type: Date, default: null },
}, { _id: false });

const customizationProjectSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'User ID is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Project title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      maxlength: [500, 'Description cannot exceed 500 characters'],
      default: '',
    },
    vehicleInfo: {
      make: { type: String, trim: true, default: '' },
      model: { type: String, trim: true, default: '' },
      year: { type: String, trim: true, default: '' },
      color: { type: String, trim: true, default: '' },
    },

    // Original vehicle image uploaded by user
    originalImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: null },
      uploadedAt: { type: Date, default: null },
    },

    // Reference image (for part replacement — the desired part)
    referenceImage: {
      url: { type: String, default: '' },
      publicId: { type: String, default: null },
      uploadedAt: { type: Date, default: null },
    },

    // AI-generated result images
    generatedImages: [generatedImageSchema],

    // Modification approach
    modificationType: {
      type: String,
      enum: ['text', 'part_replacement', 'multi_modification'],
      default: 'text',
    },

    // User's text prompt
    prompt: {
      type: String,
      trim: true,
      maxlength: [2000, 'Prompt cannot exceed 2000 characters'],
      default: '',
    },

    // Structured modification list
    modifications: [modificationSchema],

    // Project status
    status: {
      type: String,
      enum: ['draft', 'generating', 'completed', 'failed', 'quoted'],
      default: 'draft',
    },

    // Generation metadata
    generationMeta: {
      provider: { type: String, default: 'pollinations' },
      attempts: { type: Number, default: 0 },
      lastError: { type: String, default: null },
      processingTimeMs: { type: Number, default: 0 },
    },

    // Workshop quote
    quoteRequest: {
      type: quoteRequestSchema,
      default: null,
    },

    isFavorite: {
      type: Boolean,
      default: false,
    },
    isShared: {
      type: Boolean,
      default: false,
    },
    shareToken: {
      type: String,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform: (doc, ret) => {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Indexes
customizationProjectSchema.index({ userId: 1, createdAt: -1 });
customizationProjectSchema.index({ userId: 1, status: 1 });
customizationProjectSchema.index({ userId: 1, isFavorite: 1 });
customizationProjectSchema.index({ shareToken: 1 }, { sparse: true });
customizationProjectSchema.index({ 'quoteRequest.workshopId': 1, 'quoteRequest.status': 1 });

const CustomizationProject = mongoose.model('CustomizationProject', customizationProjectSchema);

module.exports = CustomizationProject;
