/**
 * User Model — Re-exports from auth module
 * Single User model shared across auth and users modules.
 */
const User = require('../auth/auth.model');
module.exports = User;
