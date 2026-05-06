const { Server } = require('socket.io');
const logger = require('../utils/logger');

let io;

const initSocket = (httpServer) => {
  const allowedOrigin = (process.env.CLIENT_URL || '')
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
  io = new Server(httpServer, {
    cors: {
      origin: allowedOrigin,
      methods: ['GET', 'POST']
    }
  });

  io.on('connection', (socket) => {
    logger.info('Socket client connected', { socketId: socket.id });

    // Join user-specific room for targeted notifications
    socket.on('join', (userId) => {
      socket.join(`user:${userId}`);
      logger.debug('Socket user joined room', { userId });
    });

    // Join admin room
    socket.on('join:admin', () => {
      socket.join('admin');
      logger.debug('Socket admin joined room', { socketId: socket.id });
    });

    socket.on('disconnect', () => {
      logger.info('Socket client disconnected', { socketId: socket.id });
    });
  });

  return io;
};

const getIO = () => {
  if (!io) {
    throw new Error('Socket.IO not initialized');
  }
  return io;
};

module.exports = { initSocket, getIO };
