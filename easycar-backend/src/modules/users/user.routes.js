/**
 * User Routes
 * GET    /api/users        — List all users (admin)
 * GET    /api/users/:id    — Get user by ID
 * PUT    /api/users/:id    — Update user
 * DELETE /api/users/:id    — Deactivate user (admin)
 */
const express = require('express');
const router = express.Router();
const { getAllUsers, getUserById, updateUser, deleteUser } = require('./user.controller');
const { protect, authorizeRoles } = require('../../middleware/auth');

// All routes require authentication
router.use(protect);

router.get('/', authorizeRoles('admin'), getAllUsers);
router.get('/:id', getUserById);
router.put('/:id', updateUser);
router.delete('/:id', authorizeRoles('admin'), deleteUser);

module.exports = router;
