/**
 * Socket.IO Configuration
 * JWT-based authentication, room management for real-time notifications
 */
const { Server } = require('socket.io');
const jwt = require('jsonwebtoken');
const config = require('./index');

let io = null;

/**
 * Initialize Socket.IO server
 * @param {http.Server} httpServer
 * @returns {Server}
 */
const initSocket = (httpServer) => {
  io = new Server(httpServer, {
    cors: {
      origin: config.corsOrigin,
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingTimeout: 60000,
    pingInterval: 25000,
  });

  // JWT Authentication middleware for socket connections
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token || socket.handshake.query?.token;
    if (!token) {
      return next(new Error('Authentication required'));
    }

    try {
      const decoded = jwt.verify(token, config.jwtSecret);
      socket.userId = decoded.id;
      socket.userRole = decoded.role;
      socket.workshopId = decoded.workshopId;
      next();
    } catch (error) {
      return next(new Error('Invalid or expired token'));
    }
  });

  io.on('connection', (socket) => {
    console.log(`[Socket] User connected: ${socket.userId} (${socket.userRole})`);

    // Join user-specific room for targeted notifications
    socket.join(`user:${socket.userId}`);

    // If workshop owner, also join workshop room
    if (socket.workshopId) {
      socket.join(`workshop:${socket.workshopId}`);
    }

    socket.on('disconnect', (reason) => {
      console.log(`[Socket] User disconnected: ${socket.userId} (${reason})`);
    });

    // Client can request to join/leave rooms
    socket.on('join-room', (room) => {
      socket.join(room);
    });

    socket.on('leave-room', (room) => {
      socket.leave(room);
    });
  });

  console.log('[Socket] Socket.IO initialized');
  return io;
};

/**
 * Get the Socket.IO instance
 */
const getIO = () => io;

module.exports = { initSocket, getIO };
