import { create } from 'zustand';
import { io, Socket } from 'socket.io-client';
import { apiFetch } from '../lib/api';

export interface Notification {
  id: string;
  userId: string;
  type: string;
  message: string;
  read: boolean;
  createdAt: string;
}

interface NotificationState {
  notifications: Notification[];
  unreadCount: number;
  socket: Socket | null;
  connectSocket: (userId: string) => void;
  disconnectSocket: () => void;
  fetchNotifications: () => Promise<void>;
  markAllRead: () => Promise<void>;
  addNotification: (notification: Notification) => void;
}

const getSocketUrl = () => {
  if (typeof window !== 'undefined') {
    const { protocol, hostname, port } = window.location;
    if (!port || port === '80' || port === '443') {
      return `${protocol}//${hostname}`;
    }
    return `${protocol}//${hostname}:5000`;
  }
  return process.env.NEXT_PUBLIC_SOCKET_URL || 'http://localhost:5000';
};

export const useNotificationStore = create<NotificationState>((set, get) => ({
  notifications: [],
  unreadCount: 0,
  socket: null,

  connectSocket: (userId) => {
    // Prevent duplicate sockets
    if (get().socket) return;

    const SOCKET_URL = getSocketUrl();
    const socketInstance = io(SOCKET_URL, {
      transports: ['websocket'],
    });

    socketInstance.on('connect', () => {
      console.log('Connected to notification server');
      socketInstance.emit('join', userId);
    });

    socketInstance.on('notification', (newNotif: Notification) => {
      get().addNotification(newNotif);
    });

    socketInstance.on('announcement', (announcement: any) => {
      const formattedNotif: Notification = {
        id: Math.random().toString(),
        userId,
        type: 'ANNOUNCEMENT',
        message: announcement.message,
        read: false,
        createdAt: announcement.createdAt,
      };
      get().addNotification(formattedNotif);
    });

    set({ socket: socketInstance });
  },

  disconnectSocket: () => {
    const activeSocket = get().socket;
    if (activeSocket) {
      activeSocket.disconnect();
      set({ socket: null });
    }
  },

  fetchNotifications: async () => {
    try {
      const data = await apiFetch<{ notifications: Notification[] }>('/notifications');
      const unread = data.notifications.filter((n) => !n.read).length;
      set({ notifications: data.notifications, unreadCount: unread });
    } catch (error) {
      console.error('Failed to load notifications', error);
    }
  },

  markAllRead: async () => {
    try {
      await apiFetch('/notifications/read', { method: 'POST' });
      set((state) => ({
        notifications: state.notifications.map((n) => ({ ...n, read: true })),
        unreadCount: 0,
      }));
    } catch (error) {
      console.error('Failed to clear notifications', error);
    }
  },

  addNotification: (notification) => {
    set((state) => {
      // Avoid duplicate keys
      const exists = state.notifications.some((n) => n.id === notification.id);
      if (exists) return {};

      const updated = [notification, ...state.notifications];
      return {
        notifications: updated,
        unreadCount: state.unreadCount + 1,
      };
    });
  },
}));
