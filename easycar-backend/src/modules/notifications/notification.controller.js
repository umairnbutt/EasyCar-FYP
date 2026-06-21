/**
 * Notification Controller
 */
const Notification = require('./notification.model');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');

/**
 * @route   GET /api/notifications
 * @desc    Get current user's notifications
 * @access  Private
 */
const getNotifications = asyncHandler(async (req, res) => {
  const notifications = await Notification.find({ userId: req.user.id })
    .sort({ createdAt: -1 })
    .limit(50);

  const unreadCount = await Notification.countDocuments({ userId: req.user.id, read: false });

  sendSuccess(res, { notifications, unreadCount });
});

/**
 * @route   POST /api/notifications
 * @desc    Create a notification
 * @access  Private
 */
const createNotification = asyncHandler(async (req, res) => {
  const { title, message, type, severity, icon, userId } = req.body;

  if (!title || !message) {
    return sendError(res, 'Title and message are required', 400);
  }

  const notification = await Notification.create({
    userId: userId || req.user.id,
    title,
    message,
    type: type || 'system',
    severity: severity || 'info',
    icon: icon || 'notifications-outline',
  });

  sendSuccess(res, { notification }, 'Notification created', 201);
});

/**
 * @route   PATCH /api/notifications/:id/read
 * @desc    Mark notification as read
 * @access  Private
 */
const markAsRead = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndUpdate(
    { _id: req.params.id, userId: req.user.id },
    { read: true },
    { new: true }
  );

  if (!notification) {
    return sendError(res, 'Notification not found', 404);
  }

  sendSuccess(res, { notification });
});

/**
 * @route   PATCH /api/notifications/read-all
 * @desc    Mark all notifications as read
 * @access  Private
 */
const markAllAsRead = asyncHandler(async (req, res) => {
  await Notification.updateMany(
    { userId: req.user.id, read: false },
    { read: true }
  );

  sendSuccess(res, null, 'All notifications marked as read');
});

/**
 * @route   DELETE /api/notifications/:id
 * @desc    Delete a notification
 * @access  Private
 */
const deleteNotification = asyncHandler(async (req, res) => {
  const notification = await Notification.findOneAndDelete({
    _id: req.params.id,
    userId: req.user.id,
  });

  if (!notification) {
    return sendError(res, 'Notification not found', 404);
  }

  sendSuccess(res, null, 'Notification deleted');
});

module.exports = { getNotifications, createNotification, markAsRead, markAllAsRead, deleteNotification };
