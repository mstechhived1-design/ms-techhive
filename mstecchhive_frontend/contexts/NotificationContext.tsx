'use client';

import React, { createContext, useContext, useEffect, useState, useCallback, useRef } from 'react';
import { getApiUrl } from '@/lib/config/env';

export interface AppNotification {
  _id: string;
  title: string;
  message: string;
  type: 'info' | 'success' | 'warning' | 'error' | 'task' | 'attendance' | 'leave' | 'general';
  isRead: boolean;
  createdAt: string;
  recipientId?: string;
  senderId?: string;
  senderName?: string;
  link?: string;
}

interface NotificationContextType {
  notifications: AppNotification[];
  unreadCount: number;
  isLoading: boolean;
  panelOpen: boolean;
  openPanel: () => void;
  closePanel: () => void;
  markAsRead: (id: string) => void;
  markAllAsRead: () => void;
  deleteNotification: (id: string) => void;
  deleteAllNotifications: () => void;
  addNotification: (n: Omit<AppNotification, '_id' | 'createdAt' | 'isRead'>) => void;
  refreshNotifications: () => void;
}

const NotificationContext = createContext<NotificationContextType>({
  notifications: [],
  unreadCount: 0,
  isLoading: false,
  panelOpen: false,
  openPanel: () => {},
  closePanel: () => {},
  markAsRead: () => {},
  markAllAsRead: () => {},
  deleteNotification: () => {},
  deleteAllNotifications: () => {},
  addNotification: () => {},
  refreshNotifications: () => {},
});

export const useNotifications = () => useContext(NotificationContext);

const STORAGE_KEY = 'mstech_notifications';
const AUTO_DELETE_TIMEOUT = 2 * 24 * 60 * 60 * 1000; // 2 days in ms

function cleanOldNotifications(notifications: AppNotification[]): AppNotification[] {
  const now = Date.now();
  return notifications.filter(n => {
    if (!n.createdAt) return true;
    const age = now - new Date(n.createdAt).getTime();
    return age < AUTO_DELETE_TIMEOUT;
  });
}

function loadFromStorage(userId: string): AppNotification[] {
  try {
    const raw = localStorage.getItem(`${STORAGE_KEY}_${userId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as AppNotification[];
    return cleanOldNotifications(parsed);
  } catch {
    return [];
  }
}

function saveToStorage(userId: string, notifications: AppNotification[]) {
  try {
    localStorage.setItem(`${STORAGE_KEY}_${userId}`, JSON.stringify(notifications));
  } catch {}
}

function generateId(): string {
  return `notif_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
}

interface NotificationProviderProps {
  children: React.ReactNode;
  userId: string;
  role: 'admin' | 'employee';
}

export function NotificationProvider({ children, userId, role }: NotificationProviderProps) {
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [panelOpen, setPanelOpen] = useState(false);
  const initialized = useRef(false);

  // Load notifications from localStorage on mount
  useEffect(() => {
    if (!userId || initialized.current) return;
    initialized.current = true;
    const stored = loadFromStorage(userId);
    setNotifications(stored);
  }, [userId]);

  // Save to localStorage whenever notifications change
  useEffect(() => {
    if (!userId || !initialized.current) return;
    saveToStorage(userId, notifications);
  }, [notifications, userId]);

  // Periodic cleanup of notifications older than 2 days
  useEffect(() => {
    if (!userId) return;
    const interval = setInterval(() => {
      setNotifications(prev => {
        const cleaned = cleanOldNotifications(prev);
        if (cleaned.length !== prev.length) {
          return cleaned;
        }
        return prev;
      });
    }, 60000); // Check every minute
    return () => clearInterval(interval);
  }, [userId]);

  // Try to fetch from backend (non-blocking)
  const refreshNotifications = useCallback(async () => {
    if (!userId) return;
    try {
      setIsLoading(true);
      const apiUrl = getApiUrl();
      const token = localStorage.getItem('token') || sessionStorage.getItem('token');
      if (!token) return;
      const res = await fetch(`${apiUrl}/notifications?recipientId=${userId}&role=${role}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        if (Array.isArray(data.notifications)) {
          setNotifications(cleanOldNotifications(data.notifications));
        }
      }
    } catch {
      // Backend might not have notifications endpoint yet — silent fail
    } finally {
      setIsLoading(false);
    }
  }, [userId, role]);

  const addNotification = useCallback((n: Omit<AppNotification, '_id' | 'createdAt' | 'isRead'>) => {
    const newNotif: AppNotification = {
      ...n,
      _id: generateId(),
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    setNotifications(prev => cleanOldNotifications([newNotif, ...prev]));
  }, []);

  const markAsRead = useCallback((id: string) => {
    setNotifications(prev =>
      prev.map(n => (n._id === id ? { ...n, isRead: true } : n))
    );
  }, []);

  const markAllAsRead = useCallback(() => {
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  }, []);

  const deleteNotification = useCallback((id: string) => {
    setNotifications(prev => prev.filter(n => n._id !== id));
  }, []);

  const deleteAllNotifications = useCallback(() => {
    setNotifications([]);
  }, []);

  const openPanel = useCallback(() => setPanelOpen(true), []);
  const closePanel = useCallback(() => setPanelOpen(false), []);

  const unreadCount = notifications.filter(n => !n.isRead).length;

  return (
    <NotificationContext.Provider
      value={{
        notifications,
        unreadCount,
        isLoading,
        panelOpen,
        openPanel,
        closePanel,
        markAsRead,
        markAllAsRead,
        deleteNotification,
        deleteAllNotifications,
        addNotification,
        refreshNotifications,
      }}
    >
      {children}
    </NotificationContext.Provider>
  );
}
