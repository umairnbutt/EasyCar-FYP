/**
 * Auth Input Validation
 * Production-grade validation with clear error messages.
 */

const EMAIL_REGEX = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)*$/;

const validateRegister = (body) => {
  const errors = [];

  // Name validation
  if (!body.name || body.name.trim().length === 0) {
    errors.push('Name is required');
  } else if (body.name.trim().length < 2) {
    errors.push('Name must be at least 2 characters');
  } else if (body.name.trim().length > 50) {
    errors.push('Name cannot exceed 50 characters');
  }

  // Email validation
  if (!body.email || body.email.trim().length === 0) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Please provide a valid email address');
  }

  // Password validation
  if (!body.password) {
    errors.push('Password is required');
  } else if (body.password.length < 6) {
    errors.push('Password must be at least 6 characters');
  } else if (body.password.length > 128) {
    errors.push('Password cannot exceed 128 characters');
  } else if (!/[A-Z]/.test(body.password)) {
    errors.push('Password must contain at least one uppercase letter');
  } else if (!/[a-z]/.test(body.password)) {
    errors.push('Password must contain at least one lowercase letter');
  } else if (!/[0-9]/.test(body.password)) {
    errors.push('Password must contain at least one number');
  }

  // Phone validation (optional but validate format if provided)
  if (body.phone && body.phone.trim().length > 0) {
    const phoneClean = body.phone.replace(/[\s\-\(\)]/g, '');
    if (!/^\+?[0-9]{7,15}$/.test(phoneClean)) {
      errors.push('Please provide a valid phone number');
    }
  }

  return errors;
};

const validateLogin = (body) => {
  const errors = [];

  if (!body.email || body.email.trim().length === 0) {
    errors.push('Email is required');
  } else if (!EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Please provide a valid email address');
  }

  if (!body.password) {
    errors.push('Password is required');
  }

  return errors;
};

const validateChangePassword = (body) => {
  const errors = [];

  if (!body.currentPassword) {
    errors.push('Current password is required');
  }

  if (!body.newPassword) {
    errors.push('New password is required');
  } else if (body.newPassword.length < 6) {
    errors.push('New password must be at least 6 characters');
  } else if (!/[A-Z]/.test(body.newPassword)) {
    errors.push('New password must contain at least one uppercase letter');
  } else if (!/[a-z]/.test(body.newPassword)) {
    errors.push('New password must contain at least one lowercase letter');
  } else if (!/[0-9]/.test(body.newPassword)) {
    errors.push('New password must contain at least one number');
  }

  if (body.currentPassword && body.newPassword && body.currentPassword === body.newPassword) {
    errors.push('New password must be different from current password');
  }

  return errors;
};

module.exports = { validateRegister, validateLogin, validateChangePassword };
