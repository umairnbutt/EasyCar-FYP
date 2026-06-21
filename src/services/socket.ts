// ============================================================
// EasyCar Socket.IO Client — Real-time notifications
// ============================================================
import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from './config';
import { getToken } from './api';

let socket: Socket | null = null;
let reconnectTimer: ReturnType<typeof setTimeout> | null = null;

/**
 * Connect to Socket.IO server with JWT authentication
 */
export const connectSocket = async (): Promise<Socket | null> => {
  try {
    const token = await getToken();
    if (!token) {
      console.log('[Socket] No token — skipping connection');
      return null;
    }

    // Disconnect existing
    if (socket?.connected) {
      socket.disconnect();
    }

    socket = io(SOCKET_URL, {
      auth: { token },
      transports: ['websocket'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 2000,
      timeout: 10000,
    });

    socket.on('connect', () => {
      console.log('[Socket] Connected:', socket?.id);
    });

    socket.on('disconnect', (reason) => {
      console.log('[Socket] Disconnected:', reason);
    });

    socket.on('connect_error', (error) => {
      console.log('[Socket] Connection error:', error.message);
    });

    return socket;
  } catch (error: any) {
    console.error('[Socket] Init error:', error.message);
    return null;
  }
};

/**
 * Disconnect from Socket.IO
 */
export const disconnectSocket = () => {
  if (reconnectTimer) {
    clearTimeout(reconnectTimer);
    reconnectTimer = null;
  }
  if (socket) {
    socket.removeAllListeners();
    socket.disconnect();
    socket = null;
    console.log('[Socket] Disconnected and cleaned up');
  }
};

/**
 * Get the current socket instance
 */
export const getSocket = (): Socket | null => socket;

/**
 * Listen for real-time notifications
 */
export const onNotification = (callback: (data: any) => void) => {
  if (socket) {
    socket.off('notification'); // Remove previous listener
    socket.on('notification', callback);
  }
};

/**
 * Remove notification listener
 */
export const offNotification = () => {
  if (socket) {
    socket.off('notification');
  }
};

export default { connectSocket, disconnectSocket, getSocket, onNotification, offNotification };
