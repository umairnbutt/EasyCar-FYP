/**
 * Auth Routes
 * POST /api/auth/register
 * POST /api/auth/login
 * POST /api/auth/select-role
 * GET  /api/auth/me
 * POST /api/auth/change-password
 * PUT  /api/auth/profile
 * POST /api/auth/google
 * POST /api/auth/facebook
 */
const express = require('express');
const router = express.Router();
const { register, login, selectRole, getMe, changePassword, updateProfile } = require('./auth.controller');
const { googleAuth, facebookAuth } = require('./oauth.controller');
const { protect } = require('../../middleware/auth');
const { authLimiter } = require('../../middleware/rateLimiter');

// Public routes (with rate limiting)
router.post('/register', authLimiter, register);
router.post('/login', authLimiter, login);

// OAuth routes (public, with rate limiting)
router.post('/google', authLimiter, googleAuth);
router.post('/facebook', authLimiter, facebookAuth);

// Protected routes
router.get('/me', protect, getMe);
router.post('/select-role', protect, selectRole);
router.post('/change-password', protect, changePassword);
router.put('/profile', protect, updateProfile);

module.exports = router;
