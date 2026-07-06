import http from 'http';
import { Server } from 'socket.io';
import app from './app';
import { NotificationService } from './services/notificationService';

const PORT = process.env.PORT || 5000;
const server = http.createServer(app);

// Initialize Socket.io
const io = new Server(server, {
  cors: {
    origin: process.env.FRONTEND_URL || 'http://localhost:3000',
    methods: ['GET', 'POST'],
    credentials: true,
  },
});

// Bind Socket.io with NotificationService
NotificationService.init(io);

io.on('connection', (socket) => {
  console.log(`Socket connected: ${socket.id}`);

  // User registers their room by userId
  socket.on('join', (userId: string) => {
    socket.join(userId);
    console.log(`Socket ${socket.id} joined room (userId): ${userId}`);
  });

  socket.on('disconnect', () => {
    console.log(`Socket disconnected: ${socket.id}`);
  });
});

// Start Server
server.listen(PORT, () => {
  console.log(`=========================================`);
  console.log(` PayFlow Backend listening on port ${PORT} `);
  console.log(` Environment: ${process.env.NODE_ENV || 'development'} `);
  console.log(`=========================================`);
});
