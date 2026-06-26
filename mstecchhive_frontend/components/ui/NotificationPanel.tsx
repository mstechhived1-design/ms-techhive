'use client';

import React, { useEffect, useRef } from 'react';
import {
  Bell,
  X,
  Check,
  CheckCheck,
  Trash2,
  Trash,
  Info,
  AlertTriangle,
  CheckCircle,
  XCircle,
  Clock,
  Calendar,
  FileText,
  Loader2,
} from 'lucide-react';
import { useNotifications, AppNotification } from '@/contexts/NotificationContext';

function formatRelativeTime(dateStr: string): string {
  const now = Date.now();
  const diff = now - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(diff / 3600000);
  const days = Math.floor(diff / 86400000);
  if (minutes < 1) return 'just now';
  if (minutes < 60) return `${minutes}m ago`;
  if (hours < 24) return `${hours}h ago`;
  if (days < 7) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString();
}

function NotifIcon({ type }: { type: AppNotification['type'] }) {
  switch (type) {
    case 'success':
      return <CheckCircle className="w-4 h-4 text-green-400" />;
    case 'warning':
      return <AlertTriangle className="w-4 h-4 text-yellow-400" />;
    case 'error':
      return <XCircle className="w-4 h-4 text-red-400" />;
    case 'task':
      return <FileText className="w-4 h-4 text-blue-400" />;
    case 'attendance':
      return <Clock className="w-4 h-4 text-purple-400" />;
    case 'leave':
      return <Calendar className="w-4 h-4 text-orange-400" />;
    default:
      return <Info className="w-4 h-4 text-zinc-400" />;
  }
}

function NotifTypeBg({ type }: { type: AppNotification['type'] }) {
  switch (type) {
    case 'success': return 'bg-green-500/10 border-green-500/20';
    case 'warning': return 'bg-yellow-500/10 border-yellow-500/20';
    case 'error': return 'bg-red-500/10 border-red-500/20';
    case 'task': return 'bg-blue-500/10 border-blue-500/20';
    case 'attendance': return 'bg-purple-500/10 border-purple-500/20';
    case 'leave': return 'bg-orange-500/10 border-orange-500/20';
    default: return 'bg-zinc-800/60 border-zinc-700/40';
  }
}

interface NotificationItemProps {
  notification: AppNotification;
  onMarkRead: (id: string) => void;
  onDelete: (id: string) => void;
}

function NotificationItem({ notification, onMarkRead, onDelete }: NotificationItemProps) {
  const { _id, title, message, type, isRead, createdAt, senderName } = notification;

  return (
    <div
      className={`
        group relative flex gap-3 p-3 rounded-xl border transition-all duration-200
        ${isRead ? 'opacity-70' : ''}
        ${NotifTypeBg({ type })}
      `}
    >
      {/* Unread indicator */}
      {!isRead && (
        <div className="absolute top-3 right-3 w-2 h-2 rounded-full bg-yellow-400 shadow-sm shadow-yellow-400/50" />
      )}

      {/* Icon */}
      <div className="flex-shrink-0 mt-0.5">
        <div className={`w-8 h-8 rounded-lg flex items-center justify-center border ${NotifTypeBg({ type })}`}>
          <NotifIcon type={type} />
        </div>
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0 pr-6">
        <p className={`text-sm font-semibold leading-tight ${isRead ? 'text-zinc-400' : 'text-white'}`}>
          {title}
        </p>
        {senderName && (
          <p className="text-xs text-yellow-500/80 mt-0.5">From: {senderName}</p>
        )}
        <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
          {message}
        </p>
        <p className="text-[10px] text-zinc-600 mt-1.5">{formatRelativeTime(createdAt)}</p>
      </div>

      {/* Actions (appear on hover) */}
      <div className="absolute right-2 bottom-2 flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
        {!isRead && (
          <button
            onClick={() => onMarkRead(_id)}
            title="Mark as read"
            className="p-1 rounded-md hover:bg-zinc-700 text-zinc-400 hover:text-green-400 transition-colors"
          >
            <Check className="w-3 h-3" />
          </button>
        )}
        <button
          onClick={() => onDelete(_id)}
          title="Delete"
          className="p-1 rounded-md hover:bg-zinc-700 text-zinc-400 hover:text-red-400 transition-colors"
        >
          <Trash2 className="w-3 h-3" />
        </button>
      </div>
    </div>
  );
}

export function NotificationPanel() {
  const {
    notifications,
    unreadCount,
    isLoading,
    panelOpen,
    closePanel,
    markAsRead,
    markAllAsRead,
    deleteNotification,
    deleteAllNotifications,
  } = useNotifications();

  const panelRef = useRef<HTMLDivElement>(null);
  const [filter, setFilter] = React.useState<'all' | 'unread' | 'read'>('all');

  const filteredNotifications = notifications.filter(notif => {
    if (filter === 'unread') return !notif.isRead;
    if (filter === 'read') return notif.isRead;
    return true;
  });

  // Close on outside click
  useEffect(() => {
    if (!panelOpen) return;
    const handler = (e: MouseEvent) => {
      if (panelRef.current && !panelRef.current.contains(e.target as Node)) {
        closePanel();
      }
    };
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, [panelOpen, closePanel]);

  // Close on Escape
  useEffect(() => {
    if (!panelOpen) return;
    const handler = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closePanel();
    };
    document.addEventListener('keydown', handler);
    return () => document.removeEventListener('keydown', handler);
  }, [panelOpen, closePanel]);

  if (!panelOpen) return null;

  return (
    <>
      {/* Backdrop */}
      <div className="fixed inset-0 z-[998] bg-black/20 backdrop-blur-[1px]" />

      {/* Panel */}
      <div
        ref={panelRef}
        className="fixed top-0 right-0 h-full w-full max-w-sm z-[999] flex flex-col bg-zinc-950 border-l border-zinc-800 shadow-2xl"
        style={{ animation: 'slideInRight 0.25s ease-out' }}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-4 border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-sm flex-shrink-0">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-yellow-500/10 border border-yellow-500/20 flex items-center justify-center">
              <Bell className="w-4 h-4 text-yellow-400" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-white">Notifications</h3>
              <p className="text-xs text-zinc-500">
                {unreadCount > 0 ? `${unreadCount} unread` : 'All caught up'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1">
            {/* Mark all read */}
            {unreadCount > 0 && (
              <button
                onClick={markAllAsRead}
                title="Mark all as read"
                className="flex items-center gap-1 px-2 py-1.5 text-xs text-zinc-400 hover:text-green-400 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <CheckCheck className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">All read</span>
              </button>
            )}
            {/* Delete all */}
            {notifications.length > 0 && (
              <button
                onClick={deleteAllNotifications}
                title="Delete all"
                className="flex items-center gap-1 px-2 py-1.5 text-xs text-zinc-400 hover:text-red-400 hover:bg-zinc-800 rounded-lg transition-colors"
              >
                <Trash className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Clear all</span>
              </button>
            )}
            {/* Close */}
            <button
              onClick={closePanel}
              className="p-1.5 text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors ml-1"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Filter tabs */}
        <div className="flex gap-1 px-4 py-2.5 border-b border-zinc-800/60 flex-shrink-0 bg-zinc-900/40">
          <span className="text-xs font-semibold text-zinc-400 self-center mr-2">Filter:</span>
          <button 
            onClick={() => setFilter('all')} 
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${filter === 'all' ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            All
          </button>
          <button 
            onClick={() => setFilter('unread')} 
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${filter === 'unread' ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            Unread
          </button>
          <button 
            onClick={() => setFilter('read')} 
            className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${filter === 'read' ? 'bg-yellow-500 text-black' : 'text-zinc-400 hover:text-white hover:bg-zinc-800'}`}
          >
            Read
          </button>
        </div>

        {/* Notifications List */}
        <div className="flex-1 overflow-y-auto p-3 space-y-2">
          {isLoading && (
            <div className="flex items-center justify-center py-12">
              <Loader2 className="w-6 h-6 text-yellow-400 animate-spin" />
            </div>
          )}

          {!isLoading && filteredNotifications.length === 0 && (
            <div className="flex flex-col items-center justify-center py-16 text-center px-6">
              <div className="w-14 h-14 rounded-full bg-zinc-800/80 flex items-center justify-center mb-4">
                <Bell className="w-6 h-6 text-zinc-600" />
              </div>
              <p className="text-sm font-semibold text-zinc-400">
                {filter === 'unread' ? 'No unread notifications' : filter === 'read' ? 'No read notifications' : 'No notifications yet'}
              </p>
              <p className="text-xs text-zinc-600 mt-1">
                {filter === 'unread' ? "You've read everything!" : filter === 'read' ? "You haven't marked anything as read yet." : "You're all caught up! New alerts will appear here."}
              </p>
            </div>
          )}

          {!isLoading &&
            filteredNotifications.map(notif => (
              <NotificationItem
                key={notif._id}
                notification={notif}
                onMarkRead={markAsRead}
                onDelete={deleteNotification}
              />
            ))}
        </div>

        {/* Footer */}
        {notifications.length > 0 && (
          <div className="px-4 py-3 border-t border-zinc-800 flex-shrink-0 bg-zinc-900/40">
            <p className="text-xs text-zinc-600 text-center">
              {notifications.length} notification{notifications.length !== 1 ? 's' : ''} total
              {unreadCount > 0 && ` · ${unreadCount} unread`}
            </p>
          </div>
        )}
      </div>

      <style jsx global>{`
        @keyframes slideInRight {
          from { transform: translateX(100%); opacity: 0; }
          to { transform: translateX(0); opacity: 1; }
        }
      `}</style>
    </>
  );
}

interface NotificationBellProps {
  className?: string;
  iconSize?: number;
  iconClassName?: string;
}

export function NotificationBell({ className = '', iconSize = 20, iconClassName = '' }: NotificationBellProps) {
  const { unreadCount, openPanel } = useNotifications();

  return (
    <button
      onClick={openPanel}
      className={`relative p-2 hover:bg-zinc-800 rounded-lg transition-colors ${className}`}
      title="Open notifications"
      aria-label={`Notifications${unreadCount > 0 ? ` (${unreadCount} unread)` : ''}`}
    >
      <Bell size={iconSize} className={`text-zinc-400 hover:text-white transition-colors ${iconClassName}`} />
      {unreadCount > 0 && (
        <span
          className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 flex items-center justify-center text-[10px] font-bold bg-yellow-500 text-black rounded-full shadow-lg shadow-yellow-500/30 animate-pulse"
        >
          {unreadCount > 99 ? '99+' : unreadCount}
        </span>
      )}
    </button>
  );
}
