/**
 * Notification Service — Centralized notification creation
 * Used by booking controller and other modules to create real-time notifications
 */
const Notification = require('./notification.model');
const User = require('../auth/auth.model');
const { Expo } = require('expo-server-sdk');

let ioInstance = null;
let expo = new Expo();

/**
 * Set the Socket.IO instance for real-time delivery
 */
const setIO = (io) => {
  ioInstance = io;
};

/**
 * Helper to check user preferences before sending
 */
const checkPreference = (user, type) => {
  if (!user || !user.notificationPreferences) return true;
  const prefs = user.notificationPreferences;
  
  if (type === 'booking' && prefs.bookings === false) return false;
  if (type === 'workshop' && prefs.workshop === false) return false;
  if (type === 'diagnostic' && prefs.diagnostics === false) return false;
  if (type === 'ai_alert' && prefs.ai === false) return false;
  if (type === 'promotion' && prefs.promotional === false) return false;
  
  return true;
};

/**
 * Create a notification and push via Socket.IO and Expo
 */
const createNotification = async ({ userId, title, message, type = 'system', severity = 'info', icon = 'notifications-outline', relatedEntityId = null, relatedEntityType = null }) => {
  try {
    const user = await User.findById(userId);
    if (!user) return null;

    if (!checkPreference(user, type)) {
      return null; // User disabled this type
    }

    const notification = await Notification.create({
      userId,
      title,
      message,
      type,
      severity,
      icon,
      relatedEntityId,
      relatedEntityType,
    });

    const payload = notification.toJSON();

    // Push via Socket.IO if available (in-app real-time)
    if (ioInstance) {
      ioInstance.to(`user:${userId}`).emit('notification', {
        notification: payload,
      });
    }

    // Push via Expo if user has token (background/closed app real-time)
    if (user.expoPushToken && Expo.isExpoPushToken(user.expoPushToken)) {
      try {
        await expo.sendPushNotificationsAsync([{
          to: user.expoPushToken,
          sound: 'default',
          title,
          body: message,
          data: { ...payload },
        }]);
      } catch (expoErr) {
        console.warn(`[NotificationService] Expo Push failed for ${userId}:`, expoErr.message);
      }
    }

    return notification;
  } catch (error) {
    console.error('[NotificationService] Failed to create notification:', error.message);
    return null;
  }
};

/**
 * Booking Notifications (Phase 3 & 4)
 */
const notifyNewBooking = async (workshopOwnerId, customerName, serviceName, bookingId) => {
  return createNotification({
    userId: workshopOwnerId,
    title: 'New Booking Request',
    message: `${customerName} has requested a ${serviceName} booking.`,
    type: 'booking',
    severity: 'info',
    icon: 'calendar-outline',
    relatedEntityId: bookingId,
    relatedEntityType: 'booking',
  });
};

const notifyBookingAccepted = async (customerId, workshopName, bookingId) => {
  return createNotification({
    userId: customerId,
    title: 'Booking Accepted',
    message: `${workshopName} accepted your booking.`,
    type: 'booking',
    severity: 'success',
    icon: 'checkmark-circle-outline',
    relatedEntityId: bookingId,
    relatedEntityType: 'booking',
  });
};

const notifyBookingRejected = async (customerId, workshopName, bookingId) => {
  return createNotification({
    userId: customerId,
    title: 'Booking Rejected',
    message: `${workshopName} declined your booking request.`,
    type: 'booking',
    severity: 'warning',
    icon: 'close-circle-outline',
    relatedEntityId: bookingId,
    relatedEntityType: 'booking',
  });
};

const notifyBookingCompleted = async (customerId, workshopName, serviceName, bookingId) => {
  return createNotification({
    userId: customerId,
    title: 'Service Completed',
    message: `Your vehicle service (${serviceName}) has been completed by ${workshopName}.`,
    type: 'booking',
    severity: 'success',
    icon: 'checkmark-done-outline',
    relatedEntityId: bookingId,
    relatedEntityType: 'booking',
  });
};

const notifyBookingCancelled = async (recipientId, cancellerName, bookingId) => {
  return createNotification({
    userId: recipientId,
    title: 'Booking Cancelled',
    message: `The booking was cancelled by ${cancellerName}.`,
    type: 'booking',
    severity: 'warning',
    icon: 'close-outline',
    relatedEntityId: bookingId,
    relatedEntityType: 'booking',
  });
};

/**
 * Diagnostic & ML Notifications (Phase 5 & 6)
 */
const notifyDiagnosticAlert = async (userId, alertType, message, severityLevel, vehicleId) => {
  return createNotification({
    userId,
    title: `${alertType} Alert`,
    message,
    type: 'diagnostic',
    severity: severityLevel === 'high_risk' || severityLevel === 'critical' ? 'critical' : severityLevel,
    icon: 'warning-outline',
    relatedEntityId: vehicleId,
    relatedEntityType: 'vehicle',
  });
};

const notifyAIPrediction = async (userId, predictionMessage, vehicleId) => {
  return createNotification({
    userId,
    title: 'Predictive Maintenance Alert',
    message: predictionMessage,
    type: 'ai_alert',
    severity: 'warning',
    icon: 'hardware-chip-outline',
    relatedEntityId: vehicleId,
    relatedEntityType: 'vehicle',
  });
};

/**
 * Customization / Quote Notifications
 */
const notifyCustomizationComplete = async (userId, projectTitle, projectId) => {
  return createNotification({
    userId,
    title: 'Customization Ready!',
    message: `Your design "${projectTitle}" has been generated.`,
    type: 'customization',
    severity: 'success',
    icon: 'color-palette',
    relatedEntityId: projectId,
    relatedEntityType: 'customization',
  });
};

const notifyQuoteRequest = async (workshopOwnerId, customerName, projectId) => {
  return createNotification({
    userId: workshopOwnerId,
    title: 'New Quote Request',
    message: `${customerName} requested a quote for a customization design.`,
    type: 'workshop',
    severity: 'info',
    icon: 'color-palette-outline',
    relatedEntityId: projectId,
    relatedEntityType: 'customization',
  });
};

const notifyQuoteResponse = async (customerId, workshopName, status, projectId) => {
  return createNotification({
    userId: customerId,
    title: status === 'quoted' ? 'Quote Received!' : 'Quote Declined',
    message: status === 'quoted'
      ? `${workshopName} has responded to your quote request.`
      : `${workshopName} declined your quote request.`,
    type: 'customization',
    severity: status === 'quoted' ? 'success' : 'warning',
    icon: status === 'quoted' ? 'pricetag-outline' : 'close-circle-outline',
    relatedEntityId: projectId,
    relatedEntityType: 'customization',
  });
};

module.exports = {
  setIO,
  createNotification,
  notifyNewBooking,
  notifyBookingAccepted,
  notifyBookingRejected,
  notifyBookingCompleted,
  notifyBookingCancelled,
  notifyDiagnosticAlert,
  notifyAIPrediction,
  notifyCustomizationComplete,
  notifyQuoteRequest,
  notifyQuoteResponse,
};

