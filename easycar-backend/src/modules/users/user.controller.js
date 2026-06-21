/**
 * User Controller
 * CRUD operations for user management.
 */
const User = require('./user.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const { AppError } = require('../../middleware/errorHandler');

/**
 * @route   GET /api/users
 * @desc    Get all users (admin only)
 * @access  Private/Admin
 */
const getAllUsers = asyncHandler(async (req, res) => {
  const page = parseInt(req.query.page, 10) || 1;
  const limit = parseInt(req.query.limit, 10) || 20;
  const skip = (page - 1) * limit;

  const users = await User.find({ isActive: true })
    .skip(skip)
    .limit(limit)
    .sort({ createdAt: -1 });

  const total = await User.countDocuments({ isActive: true });

  sendSuccess(res, {
    users,
    pagination: {
      page,
      limit,
      total,
      pages: Math.ceil(total / limit),
    },
  });
});

/**
 * @route   GET /api/users/:id
 * @desc    Get single user by ID
 * @access  Private
 */
const getUserById = asyncHandler(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) {
    return sendError(res, 'User not found', 404);
  }
  sendSuccess(res, { user });
});

/**
 * @route   PUT /api/users/:id
 * @desc    Update user profile
 * @access  Private (self or admin)
 */
const updateUser = asyncHandler(async (req, res) => {
  // Users can only update themselves (unless admin)
  if (req.user.role !== 'admin' && req.user.id !== req.params.id) {
    return sendError(res, 'Not authorized to update this profile', 403);
  }

  const allowedFields = ['name', 'phone', 'car'];
  const updates = {};
  for (const field of allowedFields) {
    if (req.body[field] !== undefined) {
      updates[field] = req.body[field];
    }
  }

  // Admin can update role
  if (req.user.role === 'admin' && req.body.role) {
    updates.role = req.body.role;
  }

  const user = await User.findByIdAndUpdate(req.params.id, updates, {
    new: true,
    runValidators: true,
  });

  if (!user) {
    return sendError(res, 'User not found', 404);
  }

  sendSuccess(res, { user }, 'Profile updated successfully');
});

/**
 * @route   DELETE /api/users/:id
 * @desc    Deactivate user (soft delete)
 * @access  Private/Admin
 */
const deleteUser = asyncHandler(async (req, res) => {
  const user = await User.findByIdAndUpdate(
    req.params.id,
    { isActive: false },
    { new: true }
  );

  if (!user) {
    return sendError(res, 'User not found', 404);
  }

  sendSuccess(res, null, 'User deactivated successfully');
});

module.exports = { getAllUsers, getUserById, updateUser, deleteUser };
