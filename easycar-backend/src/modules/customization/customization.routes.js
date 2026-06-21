/**
 * Customization Routes — AI Vehicle Customization Studio
 */
const express = require('express');
const { protect } = require('../../middleware/auth');
const { upload } = require('../../middleware/upload');
const { createRateLimiter } = require('../../middleware/rateLimiter');
const customizationController = require('./customization.controller');

const router = express.Router();

// Strict rate limiter for AI generation (10 requests per 15 minutes)
const generationLimiter = createRateLimiter(15 * 60 * 1000, 10, 'AI generation limit reached. Please try again later.');

// ─── Public Routes ───────────────────────────────────────────────────────────

router.get('/shared/:token', customizationController.getSharedProject);
router.post('/recommendations', customizationController.getStandaloneRecommendations);

// ─── Protected Routes ────────────────────────────────────────────────────────

router.use(protect); // All routes below require auth

// Stats & Library
router.get('/stats', customizationController.getStats);
router.get('/library/categories', customizationController.getCategories);
router.get('/library/:category', customizationController.getCategoryItems);

// Core CRUD
router.route('/')
  .post(upload.single('vehicleImage'), customizationController.createProject)
  .get(customizationController.getProjects);

router.route('/:id')
  .get(customizationController.getProject)
  .put(customizationController.updateProject)
  .delete(customizationController.deleteProject);

// Images
router.post('/:id/upload-image', upload.single('image'), customizationController.uploadProjectImage);

// AI Generation (Rate Limited)
router.post('/:id/generate', generationLimiter, customizationController.generateVisualization);
router.post('/:id/recommendations', customizationController.getRecommendations);

// Workshop Quotes
router.post('/:id/quote', customizationController.requestQuote);
router.patch('/:id/quote/respond', customizationController.respondToQuote);

// Actions
router.patch('/:id/favorite', customizationController.toggleFavorite);
router.post('/:id/share', customizationController.shareProject);

module.exports = router;
