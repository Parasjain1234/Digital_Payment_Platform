import { prisma } from '../lib/prisma';
import { Server } from 'socket.io';

export class NotificationService {
  private static io: Server | null = null;

  /**
   * Initializes the Socket.IO server instance.
   */
  static init(ioInstance: Server) {
    this.io = ioInstance;
  }

  /**
   * Sends a notification to a specific user.
   */
  static async sendNotification(userId: string, type: string, message: string) {
    try {
      // 1. Save to Database
      const notification = await prisma.notification.create({
        data: {
          userId,
          type,
          message,
          read: false,
        },
      });

      // 2. Broadcast via Socket.io if active
      if (this.io) {
        this.io.to(userId).emit('notification', notification);
        console.log(`Socket notification sent to user ${userId}: ${message}`);
      }

      return notification;
    } catch (error) {
      console.error(`Failed to send notification to user ${userId}:`, error);
      return null;
    }
  }

  /**
   * Sends an admin announcement to all users.
   */
  static async sendAnnouncement(message: string) {
    try {
      // 1. Get all users
      const users = await prisma.user.findMany({ select: { id: true } });

      // 2. Bulk create notification records
      await prisma.notification.createMany({
        data: users.map((u) => ({
          userId: u.id,
          type: 'ANNOUNCEMENT',
          message,
          read: false,
        })),
      });

      // 3. Broadcast to all connected sockets
      if (this.io) {
        this.io.emit('announcement', {
          type: 'ANNOUNCEMENT',
          message,
          createdAt: new Date(),
        });
      }

      console.log(`Broadcasted announcement: ${message}`);
    } catch (error) {
      console.error('Failed to send announcement:', error);
    }
  }
}
