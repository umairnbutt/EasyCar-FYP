/**
 * Customization Controller — AI Vehicle Customization Studio
 * Handles CRUD for projects, AI generation, recommendations, quotes, sharing.
 */
const crypto = require('crypto');
const CustomizationProject = require('./customization.model');
const {
  generateCustomization,
  generatePartReplacement,
  generateMultiModification,
  getAIRecommendations,
  getModificationLibrary,
  getLibraryCategories,
} = require('./ai-provider.service');
const { uploadToCloudinary, deleteFromCloudinary } = require('../../middleware/upload');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const { AppError } = require('../../middleware/errorHandler');
const notificationService = require('../notifications/notification.service');

// ═══════════════════════════════════════════════════════════════════════════
// CREATE PROJECT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * POST /api/customization
 * Create a new customization project with uploaded vehicle image
 * Accepts multipart/form-data with 'vehicleImage' file field
 */
const createProject = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { title, description, make, model, year, color, modificationType } = req.body;

  if (!title || !title.trim()) {
    return sendError(res, 'Project title is required', 400);
  }

  // Check project limit per user (max 50)
  const projectCount = await CustomizationProject.countDocuments({ userId });
  if (projectCount >= 50) {
    return sendError(res, 'Maximum project limit reached (50). Please delete old projects.', 400);
  }

  let originalImage = { url: '', publicId: null, uploadedAt: null };

  // Handle vehicle image upload
  if (req.file) {
    try {
      const result = await uploadToCloudinary(
        req.file.buffer,
        'easycar/customization/originals',
        `orig_${userId}_${Date.now()}`
      );
      originalImage = {
        url: result.url,
        publicId: result.publicId,
        uploadedAt: new Date(),
      };
    } catch (err) {
      console.error('[Customization] Image upload failed:', err.message);
      return sendError(res, 'Failed to upload vehicle image', 500);
    }
  }

  const project = await CustomizationProject.create({
    userId,
    title: title.trim(),
    description: (description || '').trim(),
    vehicleInfo: {
      make: (make || '').trim(),
      model: (model || '').trim(),
      year: (year || '').trim(),
      color: (color || '').trim(),
    },
    originalImage,
    modificationType: modificationType || 'text',
    status: 'draft',
  });

  console.log(`[Customization] Project created: ${project._id} by user ${userId}`);
  sendSuccess(res, { project }, 'Project created successfully', 201);
});

// ═══════════════════════════════════════════════════════════════════════════
// LIST PROJECTS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/customization
 * List user's projects with optional filters
 * Query: ?status=completed&favorite=true&page=1&limit=20
 */
const getProjects = asyncHandler(async (req, res) => {
  const userId = req.user.id;
  const { status, favorite, page = 1, limit = 20, sort = '-createdAt' } = req.query;

  const filter = { userId };
  if (status) filter.status = status;
  if (favorite === 'true') filter.isFavorite = true;

  const skip = (parseInt(page) - 1) * parseInt(limit);
  const [projects, total] = await Promise.all([
    CustomizationProject.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean(),
    CustomizationProject.countDocuments(filter),
  ]);

  sendSuccess(res, {
    projects,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total,
      pages: Math.ceil(total / parseInt(limit)),
    },
  });
});

// ═══════════════════════════════════════════════════════════════════════════
// GET PROJECT DETAIL
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/customization/:id
 */
const getProject = asyncHandler(async (req, res) => {
  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).lean();

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  sendSuccess(res, { project });
});

// ═══════════════════════════════════════════════════════════════════════════
// UPDATE PROJECT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * PUT /api/customization/:id
 * Update title, description, prompt, modifications
 */
const updateProject = asyncHandler(async (req, res) => {
  const { title, description, prompt, modifications, vehicleInfo } = req.body;
  const update = {};

  if (title !== undefined) update.title = title.trim();
  if (description !== undefined) update.description = description.trim();
  if (prompt !== undefined) update.prompt = prompt.trim();
  if (modifications !== undefined) update.modifications = modifications;
  if (vehicleInfo !== undefined) update.vehicleInfo = vehicleInfo;

  const project = await CustomizationProject.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { $set: update },
    { new: true, runValidators: true }
  );

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  sendSuccess(res, { project }, 'Project updated');
});

// ═══════════════════════════════════════════════════════════════════════════
// DELETE PROJECT
// ═══════════════════════════════════════════════════════════════════════════

/**
 * DELETE /api/customization/:id
 */
const deleteProject = asyncHandler(async (req, res) => {
  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  // Cleanup Cloudinary images
  const publicIds = [];
  if (project.originalImage?.publicId) publicIds.push(project.originalImage.publicId);
  if (project.referenceImage?.publicId) publicIds.push(project.referenceImage.publicId);
  project.generatedImages.forEach(img => {
    if (img.publicId) publicIds.push(img.publicId);
  });

  // Delete images in parallel (don't block on failures)
  await Promise.allSettled(publicIds.map(id => deleteFromCloudinary(id)));

  await CustomizationProject.deleteOne({ _id: project._id });
  console.log(`[Customization] Project deleted: ${project._id}`);
  sendSuccess(res, null, 'Project deleted');
});

// ═══════════════════════════════════════════════════════════════════════════
// UPLOAD IMAGES (original or reference)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * POST /api/customization/:id/upload-image
 * Upload original or reference image to an existing project
 * Query: ?type=original or ?type=reference
 */
const uploadProjectImage = asyncHandler(async (req, res) => {
  const { type = 'original' } = req.query;

  if (!req.file) {
    return sendError(res, 'No image file provided', 400);
  }

  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  // Delete old image if exists
  const imageField = type === 'reference' ? 'referenceImage' : 'originalImage';
  if (project[imageField]?.publicId) {
    await deleteFromCloudinary(project[imageField].publicId).catch(() => {});
  }

  // Upload new image
  const folder = type === 'reference' ? 'easycar/customization/references' : 'easycar/customization/originals';
  const result = await uploadToCloudinary(
    req.file.buffer,
    folder,
    `${type}_${req.user.id}_${Date.now()}`
  );

  project[imageField] = {
    url: result.url,
    publicId: result.publicId,
    uploadedAt: new Date(),
  };
  await project.save();

  sendSuccess(res, { project }, `${type} image uploaded`);
});

// ═══════════════════════════════════════════════════════════════════════════
// GENERATE AI VISUALIZATION
// ═══════════════════════════════════════════════════════════════════════════

/**
 * POST /api/customization/:id/generate
 * Generate AI visualization for the project
 * Body: { prompt?, modifications?, provider? }
 */
const generateVisualization = asyncHandler(async (req, res) => {
  const { prompt, modifications, provider } = req.body;

  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  if (!project.originalImage?.url) {
    return sendError(res, 'Please upload a vehicle image first', 400);
  }

  // Update prompt/modifications if provided
  if (prompt) project.prompt = prompt.trim();
  if (modifications) project.modifications = modifications;

  const userPrompt = project.prompt || 'Enhance this vehicle with professional modifications';

  // Set generating status
  project.status = 'generating';
  project.generationMeta.attempts += 1;
  await project.save();

  console.log(`[Customization] Generating visualization for project ${project._id}...`);

  let result;
  try {
    switch (project.modificationType) {
      case 'part_replacement':
        result = await generatePartReplacement(
          project.originalImage.url,
          userPrompt,
          project.vehicleInfo,
          { provider }
        );
        break;

      case 'multi_modification':
        result = await generateMultiModification(
          project.modifications.length > 0 ? project.modifications : [{ description: userPrompt }],
          project.vehicleInfo,
          { provider }
        );
        break;

      case 'text':
      default:
        result = await generateCustomization(
          userPrompt,
          project.vehicleInfo,
          'text',
          { provider }
        );
        break;
    }

    if (result.success) {
      // Add generated image to array
      project.generatedImages.push({
        url: result.url,
        publicId: result.publicId,
        prompt: userPrompt,
        provider: result.provider,
        generatedAt: new Date(),
      });
      project.status = 'completed';
      project.generationMeta.provider = result.provider;
      project.generationMeta.processingTimeMs = result.processingTimeMs;
      project.generationMeta.lastError = null;
      await project.save();

      // Send notification
      await notificationService.createNotification({
        userId: req.user.id,
        title: 'Customization Ready!',
        message: `Your design "${project.title}" has been generated`,
        type: 'customization_complete',
        icon: 'color-palette',
        relatedId: project._id,
        relatedType: 'customization',
      });

      console.log(`[Customization] Generation successful for project ${project._id}`);
      sendSuccess(res, { project: project.toJSON() }, 'Visualization generated successfully');
    } else {
      project.status = 'failed';
      project.generationMeta.lastError = result.error;
      await project.save();
      sendError(res, `Generation failed: ${result.error}`, 500);
    }
  } catch (error) {
    project.status = 'failed';
    project.generationMeta.lastError = error.message;
    await project.save();
    console.error(`[Customization] Generation error:`, error.message);
    sendError(res, 'An error occurred during image generation. Please try again.', 500);
  }
});

// ═══════════════════════════════════════════════════════════════════════════
// AI RECOMMENDATIONS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * POST /api/customization/:id/recommendations
 * Get AI-powered modification recommendations
 */
const getRecommendations = asyncHandler(async (req, res) => {
  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  }).lean();

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  const recommendations = await getAIRecommendations(project.vehicleInfo);
  sendSuccess(res, { recommendations });
});

/**
 * POST /api/customization/recommendations
 * Get recommendations without a project (standalone)
 * Body: { make, model, year, color }
 */
const getStandaloneRecommendations = asyncHandler(async (req, res) => {
  const { make, model, year, color } = req.body;
  const vehicleInfo = { make, model, year, color };
  const recommendations = await getAIRecommendations(vehicleInfo);
  sendSuccess(res, { recommendations });
});

// ═══════════════════════════════════════════════════════════════════════════
// QUOTE REQUEST (Customer → Workshop)
// ═══════════════════════════════════════════════════════════════════════════

/**
 * POST /api/customization/:id/quote
 * Send quote request to workshop
 * Body: { workshopId, customerNotes }
 */
const requestQuote = asyncHandler(async (req, res) => {
  const { workshopId, customerNotes } = req.body;

  if (!workshopId) {
    return sendError(res, 'Workshop ID is required', 400);
  }

  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  if (project.generatedImages.length === 0) {
    return sendError(res, 'Generate a visualization first before requesting a quote', 400);
  }

  // Get workshop info
  const Workshop = require('../workshops/workshop.model');
  const workshop = await Workshop.findById(workshopId).lean();
  if (!workshop) {
    return sendError(res, 'Workshop not found', 404);
  }

  project.quoteRequest = {
    workshopId,
    workshopName: workshop.name || 'Workshop',
    status: 'pending',
    customerNotes: (customerNotes || '').trim(),
    requestedAt: new Date(),
  };
  project.status = 'quoted';
  await project.save();

  // Notify workshop owner
  if (workshop.ownerId) {
    const User = require('../auth/auth.model');
    const customer = await User.findById(req.user.id).select('name').lean();
    await notificationService.createNotification({
      userId: workshop.ownerId,
      title: 'New Customization Quote Request',
      message: `${customer?.name || 'A customer'} wants a quote for "${project.title}"`,
      type: 'quote_request',
      icon: 'color-palette-outline',
      relatedId: project._id,
      relatedType: 'customization',
    });
  }

  console.log(`[Customization] Quote requested: project ${project._id} → workshop ${workshopId}`);
  sendSuccess(res, { project }, 'Quote request sent to workshop');
});

/**
 * PATCH /api/customization/:id/quote/respond
 * Workshop responds to quote
 * Body: { status, estimatedCost, estimatedTime, workshopNotes }
 */
const respondToQuote = asyncHandler(async (req, res) => {
  const { status, estimatedCost, estimatedTime, workshopNotes } = req.body;

  if (!['quoted', 'rejected'].includes(status)) {
    return sendError(res, 'Status must be "quoted" or "rejected"', 400);
  }

  const project = await CustomizationProject.findById(req.params.id);
  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  if (!project.quoteRequest || project.quoteRequest.status !== 'pending') {
    return sendError(res, 'No pending quote request found', 400);
  }

  // Verify the responder is the workshop owner
  const Workshop = require('../workshops/workshop.model');
  const workshop = await Workshop.findById(project.quoteRequest.workshopId).lean();
  if (!workshop || workshop.ownerId?.toString() !== req.user.id) {
    return sendError(res, 'You are not authorized to respond to this quote', 403);
  }

  project.quoteRequest.status = status;
  project.quoteRequest.estimatedCost = estimatedCost || 0;
  project.quoteRequest.estimatedTime = estimatedTime || '';
  project.quoteRequest.workshopNotes = (workshopNotes || '').trim();
  project.quoteRequest.respondedAt = new Date();
  await project.save();

  // Notify customer
  await notificationService.createNotification({
    userId: project.userId,
    title: status === 'quoted' ? 'Quote Received!' : 'Quote Declined',
    message: status === 'quoted'
      ? `${workshop.name} quoted PKR ${(estimatedCost || 0).toLocaleString()} for "${project.title}"`
      : `${workshop.name} declined the quote for "${project.title}"`,
    type: 'quote_response',
    icon: status === 'quoted' ? 'pricetag-outline' : 'close-circle-outline',
    relatedId: project._id,
    relatedType: 'customization',
  });

  console.log(`[Customization] Quote ${status} for project ${project._id}`);
  sendSuccess(res, { project }, `Quote ${status}`);
});

// ═══════════════════════════════════════════════════════════════════════════
// FAVORITE / SHARE
// ═══════════════════════════════════════════════════════════════════════════

/**
 * PATCH /api/customization/:id/favorite
 */
const toggleFavorite = asyncHandler(async (req, res) => {
  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  project.isFavorite = !project.isFavorite;
  await project.save();

  sendSuccess(res, { isFavorite: project.isFavorite }, project.isFavorite ? 'Added to favorites' : 'Removed from favorites');
});

/**
 * POST /api/customization/:id/share
 */
const shareProject = asyncHandler(async (req, res) => {
  const project = await CustomizationProject.findOne({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!project) {
    return sendError(res, 'Project not found', 404);
  }

  if (!project.shareToken) {
    project.shareToken = crypto.randomBytes(16).toString('hex');
    project.isShared = true;
    await project.save();
  }

  sendSuccess(res, { shareToken: project.shareToken, isShared: true });
});

/**
 * GET /api/customization/shared/:token
 * Public endpoint — no auth required
 */
const getSharedProject = asyncHandler(async (req, res) => {
  const project = await CustomizationProject.findOne({
    shareToken: req.params.token,
    isShared: true,
  })
    .select('-userId')
    .lean();

  if (!project) {
    return sendError(res, 'Shared project not found', 404);
  }

  sendSuccess(res, { project });
});

// ═══════════════════════════════════════════════════════════════════════════
// MODIFICATION LIBRARY
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/customization/library/categories
 */
const getCategories = asyncHandler(async (req, res) => {
  const categories = getLibraryCategories();
  sendSuccess(res, { categories });
});

/**
 * GET /api/customization/library/:category
 */
const getCategoryItems = asyncHandler(async (req, res) => {
  const library = getModificationLibrary(req.params.category);
  if (!library || Object.keys(library).length === 0) {
    return sendError(res, 'Category not found', 404);
  }
  sendSuccess(res, { library });
});

// ═══════════════════════════════════════════════════════════════════════════
// STATS
// ═══════════════════════════════════════════════════════════════════════════

/**
 * GET /api/customization/stats
 */
const getStats = asyncHandler(async (req, res) => {
  const userId = req.user.id;

  const [totalProjects, completedProjects, favoriteCount, quotedCount] = await Promise.all([
    CustomizationProject.countDocuments({ userId }),
    CustomizationProject.countDocuments({ userId, status: 'completed' }),
    CustomizationProject.countDocuments({ userId, isFavorite: true }),
    CustomizationProject.countDocuments({ userId, status: 'quoted' }),
  ]);

  // Count total generations
  const genAgg = await CustomizationProject.aggregate([
    { $match: { userId: require('mongoose').Types.ObjectId.createFromHexString(userId) } },
    { $project: { genCount: { $size: '$generatedImages' } } },
    { $group: { _id: null, total: { $sum: '$genCount' } } },
  ]);
  const totalGenerations = genAgg[0]?.total || 0;

  sendSuccess(res, {
    stats: {
      totalProjects,
      completedProjects,
      totalGenerations,
      favoriteCount,
      quotedCount,
    },
  });
});

module.exports = {
  createProject,
  getProjects,
  getProject,
  updateProject,
  deleteProject,
  uploadProjectImage,
  generateVisualization,
  getRecommendations,
  getStandaloneRecommendations,
  requestQuote,
  respondToQuote,
  toggleFavorite,
  shareProject,
  getSharedProject,
  getCategories,
  getCategoryItems,
  getStats,
};
