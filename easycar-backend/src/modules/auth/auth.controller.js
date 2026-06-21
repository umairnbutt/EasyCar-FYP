/**
 * Auth Controller
 * Handles user registration, login, profile retrieval, update, password change, and role selection.
 */
const jwt = require('jsonwebtoken');
const User = require('./auth.model');
const config = require('../../config');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');
const { AppError } = require('../../middleware/errorHandler');
const { validateRegister, validateLogin, validateChangePassword } = require('./auth.validation');

/**
 * Generate JWT token — includes role and workshopId for role-based routing
 */
const generateToken = (user) => {
  return jwt.sign(
    {
      id: user._id,
      role: user.role,
      workshopId: user.workshopId || null,
    },
    config.jwtSecret,
    { expiresIn: config.jwtExpiresIn }
  );
};

/**
 * @route   POST /api/auth/register
 * @desc    Register a new user (role defaults to 'user', roleSelectedAt = null)
 * @access  Public
 */
const register = asyncHandler(async (req, res) => {
  // Validate input
  const errors = validateRegister(req.body);
  if (errors.length > 0) {
    return sendError(res, errors.join('. '), 400);
  }

  const { name, email, phone, password, carMake, carModel, carYear } = req.body;

  // Check if user already exists
  const existingUser = await User.findOne({ email: email.toLowerCase() });
  if (existingUser) {
    return sendError(res, 'An account with this email already exists', 409);
  }

  // Create user — role defaults to 'user', roleSelectedAt = null (needs selection)
  const user = await User.create({
    name: name.trim(),
    email: email.toLowerCase().trim(),
    phone: phone || '',
    password,
    provider: 'local',
    role: 'user',
    roleSelectedAt: null,
    car: {
      make: carMake || '',
      model: carModel || '',
      year: carYear || '',
    },
  });

  // Generate token
  const token = generateToken(user);

  // Send response (password excluded via toJSON transform)
  sendSuccess(
    res,
    {
      token,
      user: user.toJSON(),
    },
    'Registration successful',
    201
  );
});

/**
 * @route   POST /api/auth/login
 * @desc    Login user and return JWT
 * @access  Public
 */
const login = asyncHandler(async (req, res) => {
  // Validate input
  const errors = validateLogin(req.body);
  if (errors.length > 0) {
    return sendError(res, errors.join('. '), 400);
  }

  const { email, password } = req.body;

  // Find user and include password for comparison
  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    return sendError(res, 'Invalid email or password', 401);
  }

  // Check if this is an OAuth-only account
  if (user.provider !== 'local' && !user.password) {
    return sendError(res, `This account uses ${user.provider} sign-in. Please use the ${user.provider} button to log in.`, 400);
  }

  // Check if account is active
  if (!user.isActive) {
    return sendError(res, 'Your account has been deactivated. Please contact support.', 403);
  }

  // Compare password
  const isPasswordMatch = await user.comparePassword(password);
  if (!isPasswordMatch) {
    return sendError(res, 'Invalid email or password', 401);
  }

  // Generate token
  const token = generateToken(user);

  // Send response (password excluded via toJSON transform)
  sendSuccess(res, {
    token,
    user: user.toJSON(),
  }, 'Login successful');
});

/**
 * @route   POST /api/auth/select-role
 * @desc    Select role after signup (user or workshop)
 * @access  Private
 */
const selectRole = asyncHandler(async (req, res) => {
  const { role } = req.body;

  // Validate role
  const validRoles = ['user', 'workshop'];
  if (!role || !validRoles.includes(role)) {
    return sendError(res, `Invalid role. Must be one of: ${validRoles.join(', ')}`, 400);
  }

  const user = await User.findById(req.user.id);
  if (!user) {
    return sendError(res, 'User not found', 404);
  }

  // If role already selected and is different, prevent change (unless admin)
  if (user.roleSelectedAt && user.role !== role && req.user.role !== 'admin') {
    return sendError(res, 'Role has already been selected. Contact support to change.', 400);
  }

  // Update role
  user.role = role;
  user.roleSelectedAt = new Date();
  await user.save();

  // Generate new token with updated role
  const token = generateToken(user);

  sendSuccess(res, {
    token,
    user: user.toJSON(),
  }, `Role set to ${role === 'workshop' ? 'Workshop Owner' : 'Customer'} successfully`);
});

/**
 * @route   GET /api/auth/me
 * @desc    Get current logged in user
 * @access  Private
 */
const getMe = asyncHandler(async (req, res) => {
  const user = await User.findById(req.user.id);
  if (!user) {
    return sendError(res, 'User not found', 404);
  }

  sendSuccess(res, { user });
});

/**
 * @route   POST /api/auth/change-password
 * @desc    Change current user's password
 * @access  Private
 */
const changePassword = asyncHandler(async (req, res) => {
  // Validate input
  const errors = validateChangePassword(req.body);
  if (errors.length > 0) {
    return sendError(res, errors.join('. '), 400);
  }

  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user.id).select('+password');
  if (!user) return sendError(res, 'User not found', 404);

  // Check if OAuth-only account
  if (user.provider !== 'local' && !user.password) {
    return sendError(res, 'Password cannot be changed for OAuth accounts', 400);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    return sendError(res, 'Current password is incorrect', 401);
  }

  user.password = newPassword;
  await user.save();

  sendSuccess(res, null, 'Password changed successfully');
});

/**
 * @route   PUT /api/auth/profile
 * @desc    Update current user's profile
 * @access  Private
 */
const updateProfile = asyncHandler(async (req, res) => {
  const { name, phone, car, expoPushToken, notificationPreferences } = req.body;
  const updates = {};
  if (name !== undefined) {
    if (name.trim().length < 2) return sendError(res, 'Name must be at least 2 characters', 400);
    updates.name = name.trim();
  }
  if (phone !== undefined) updates.phone = phone.trim();
  if (car !== undefined) updates.car = car;
  if (expoPushToken !== undefined) updates.expoPushToken = expoPushToken;
  if (notificationPreferences !== undefined) updates.notificationPreferences = notificationPreferences;

  if (Object.keys(updates).length === 0) {
    return sendError(res, 'No fields to update', 400);
  }

  const user = await User.findByIdAndUpdate(req.user.id, updates, { new: true, runValidators: true });
  if (!user) return sendError(res, 'User not found', 404);

  sendSuccess(res, { user }, 'Profile updated successfully');
});

module.exports = { register, login, selectRole, getMe, changePassword, updateProfile };
