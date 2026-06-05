"use client";

import { Bell, X, CheckCheck } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useEffect, useRef } from 'react';

interface Notification {
  _id: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  bookingId: string;
}

interface Props {
  notifications: Notification[];
  onClose: () => void;
  onMarkRead: (id: string) => void;
  onMarkAllRead: () => void;
}

export default function NotificationsDropdown({ notifications, onClose, onMarkRead, onMarkAllRead }: Props) {
  const router = useRouter();
  const ref = useRef<HTMLDivElement>(null);

  // Close on outside click
  useEffect(() => {
    const handleClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) {
        onClose();
      }
    };
    document.addEventListener('mousedown', handleClick);
    return () => document.removeEventListener('mousedown', handleClick);
  }, [onClose]);

  const handleNotificationClick = async (n: Notification) => {
    if (!n.isRead) {
      await fetch(`/api/notifications/${n._id}`, { method: 'PATCH' });
      onMarkRead(n._id);
    }
    onClose();
    router.push('/dashboard');
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const formatTime = (dateStr: string) => {
    const diff = Date.now() - new Date(dateStr).getTime();
    const mins = Math.floor(diff / 60000);
    if (mins < 1) return 'Abhi';
    if (mins < 60) return `${mins} min pehle`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs} ghante pehle`;
    return `${Math.floor(hrs / 24)} din pehle`;
  };

  return (
    <div
      ref={ref}
      className="absolute right-0 top-12 w-80 bg-white dark:bg-gray-800 rounded-2xl shadow-2xl border border-gray-100 dark:border-gray-700 z-50 overflow-hidden"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-gray-700">
        <div className="flex items-center gap-2">
          <Bell size={16} className="text-[#00AFF5]" />
          <span className="font-bold text-gray-900 dark:text-white text-sm">Notifications</span>
          {unreadCount > 0 && (
            <span className="bg-[#00AFF5] text-white text-xs font-bold px-2 py-0.5 rounded-full">
              {unreadCount}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          {unreadCount > 0 && (
            <button
              onClick={async () => {
                await fetch('/api/notifications', { method: 'DELETE' });
                onMarkAllRead();
              }}
              className="text-xs text-[#00AFF5] hover:underline font-medium flex items-center gap-1"
            >
              <CheckCheck size={14} /> Sab padh liya
            </button>
          )}
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600 transition-colors">
            <X size={16} />
          </button>
        </div>
      </div>

      {/* List */}
      <div className="max-h-80 overflow-y-auto">
        {notifications.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            No notifications yet
          </div>
        ) : (
          notifications.map((n) => (
            <button
              key={n._id}
              onClick={() => handleNotificationClick(n)}
              className={`w-full text-left px-4 py-3 border-b border-gray-50 dark:border-gray-700/50 hover:bg-gray-50 dark:hover:bg-gray-700/50 transition-colors flex items-start gap-3 ${
                !n.isRead ? 'bg-blue-50/60 dark:bg-blue-900/20' : ''
              }`}
            >
              {!n.isRead && (
                <span className="mt-1.5 w-2 h-2 rounded-full bg-[#00AFF5] flex-shrink-0" />
              )}
              {n.isRead && <span className="mt-1.5 w-2 h-2 flex-shrink-0" />}
              <div className="flex-1 min-w-0">
                <p className="text-sm text-gray-800 dark:text-gray-200 font-medium leading-snug">
                  {n.message}
                </p>
                <p className="text-xs text-gray-400 mt-1">{formatTime(n.createdAt)}</p>
              </div>
            </button>
          ))
        )}
      </div>
    </div>
  );
}
