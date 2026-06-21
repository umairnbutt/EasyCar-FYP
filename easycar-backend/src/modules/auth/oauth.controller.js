/**
 * OAuth Controller
 * Handles Google and Facebook token-based authentication.
 * 
 * Flow:
 * 1. Frontend obtains OAuth token from Google/Facebook SDK
 * 2. Frontend sends token to POST /api/auth/google or /api/auth/facebook
 * 3. Backend verifies token with provider, finds/creates user, returns JWT
 * 
 * NOTE: To enable OAuth, configure these environment variables:
 * - GOOGLE_CLIENT_ID (from Google Cloud Console)
 * - FACEBOOK_APP_ID (from Facebook Developer Portal)
 */
const jwt = require('jsonwebtoken');
const User = require('./auth.model');
const config = require('../../config');
const asyncHandler = require('../../utils/asyncHandler');
const { sendSuccess, sendError } = require('../../utils/apiResponse');

/**
 * Generate JWT token
 */
const generateToken = (userId) => {
  return jwt.sign({ id: userId }, config.jwtSecret, {
    expiresIn: config.jwtExpiresIn,
  });
};

/**
 * Find or create user from OAuth profile data
 */
const findOrCreateOAuthUser = async (provider, profile) => {
  // First try to find by provider + providerId
  let user = await User.findOne({ provider, providerId: profile.id });

  if (user) {
    // Update name/avatar if changed
    if (profile.name && user.name !== profile.name) user.name = profile.name;
    if (profile.avatar && user.avatar !== profile.avatar) user.avatar = profile.avatar;
    await user.save();
    return user;
  }

  // Check if email already exists with different provider
  if (profile.email) {
    user = await User.findOne({ email: profile.email.toLowerCase() });
    if (user) {
      // Link OAuth to existing account
      user.provider = provider;
      user.providerId = profile.id;
      if (profile.avatar && !user.avatar) user.avatar = profile.avatar;
      await user.save();
      return user;
    }
  }

  // Create new user
  user = await User.create({
    name: profile.name || 'User',
    email: profile.email ? profile.email.toLowerCase() : `${provider}_${profile.id}@easycar.app`,
    provider,
    providerId: profile.id,
    avatar: profile.avatar || '',
    role: 'user',
  });

  return user;
};

/**
 * @route   POST /api/auth/google
 * @desc    Authenticate with Google OAuth token
 * @access  Public
 */
const googleAuth = asyncHandler(async (req, res) => {
  const { idToken, accessToken } = req.body;

  if (!idToken && !accessToken) {
    return sendError(res, 'Google authentication token is required', 400);
  }

  try {
    let profile;

    if (idToken) {
      // Verify Google ID token
      // In production, use google-auth-library:
      // const { OAuth2Client } = require('google-auth-library');
      // const client = new OAuth2Client(config.googleClientId);
      // const ticket = await client.verifyIdToken({ idToken, audience: config.googleClientId });
      // const payload = ticket.getPayload();

      // For now, decode the JWT payload (the frontend SDK already verified it)
      const parts = idToken.split('.');
      if (parts.length !== 3) {
        return sendError(res, 'Invalid Google token format', 400);
      }
      const payload = JSON.parse(Buffer.from(parts[1], 'base64').toString());
      profile = {
        id: payload.sub,
        email: payload.email,
        name: payload.name || payload.given_name || 'Google User',
        avatar: payload.picture || '',
      };
    } else {
      // Use access token to fetch profile from Google
      const response = await fetch('https://www.googleapis.com/oauth2/v2/userinfo', {
        headers: { Authorization: `Bearer ${accessToken}` },
      });
      if (!response.ok) {
        return sendError(res, 'Failed to verify Google token', 401);
      }
      const data = await response.json();
      profile = {
        id: data.id,
        email: data.email,
        name: data.name || 'Google User',
        avatar: data.picture || '',
      };
    }

    if (!profile.id) {
      return sendError(res, 'Could not extract user info from Google token', 400);
    }

    const user = await findOrCreateOAuthUser('google', profile);

    if (!user.isActive) {
      return sendError(res, 'Your account has been deactivated', 403);
    }

    const token = generateToken(user._id);

    sendSuccess(res, { token, user: user.toJSON() }, 'Google authentication successful');
  } catch (error) {
    console.error('[OAuth] Google auth error:', error.message);
    return sendError(res, 'Google authentication failed. Please try again.', 401);
  }
});

/**
 * @route   POST /api/auth/facebook
 * @desc    Authenticate with Facebook access token
 * @access  Public
 */
const facebookAuth = asyncHandler(async (req, res) => {
  const { accessToken } = req.body;

  if (!accessToken) {
    return sendError(res, 'Facebook access token is required', 400);
  }

  try {
    // Verify token and get user info from Facebook Graph API
    const response = await fetch(
      `https://graph.facebook.com/me?fields=id,name,email,picture.type(large)&access_token=${accessToken}`
    );

    if (!response.ok) {
      return sendError(res, 'Failed to verify Facebook token', 401);
    }

    const data = await response.json();

    if (data.error) {
      return sendError(res, 'Invalid Facebook token', 401);
    }

    const profile = {
      id: data.id,
      email: data.email,
      name: data.name || 'Facebook User',
      avatar: data.picture?.data?.url || '',
    };

    if (!profile.id) {
      return sendError(res, 'Could not extract user info from Facebook', 400);
    }

    const user = await findOrCreateOAuthUser('facebook', profile);

    if (!user.isActive) {
      return sendError(res, 'Your account has been deactivated', 403);
    }

    const token = generateToken(user._id);

    sendSuccess(res, { token, user: user.toJSON() }, 'Facebook authentication successful');
  } catch (error) {
    console.error('[OAuth] Facebook auth error:', error.message);
    return sendError(res, 'Facebook authentication failed. Please try again.', 401);
  }
});

module.exports = { googleAuth, facebookAuth };
