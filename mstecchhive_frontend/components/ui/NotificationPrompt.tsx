import React, { useEffect, useState } from 'react';
import { Bell, X } from 'lucide-react';

interface NotificationPromptProps {
  userId: string;
}

export function NotificationPrompt({ userId }: NotificationPromptProps) {
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Check if permission choice is already saved in localStorage for this user
    const savedChoice = localStorage.getItem(`notification_prompt_choice_${userId}`);
    
    // Check current browser permission
    const currentPermission = 'Notification' in window ? Notification.permission : 'denied';

    // Show prompt only if no choice is saved, and permission is still default
    if (!savedChoice && currentPermission === 'default') {
      // Small delay for natural feel after page load
      const timer = setTimeout(() => {
        setIsOpen(true);
      }, 3000);
      return () => clearTimeout(timer);
    }
  }, [userId]);

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      alert('This browser does not support desktop notifications.');
      setIsOpen(false);
      return;
    }

    try {
      const permission = await Notification.requestPermission();
      localStorage.setItem(`notification_prompt_choice_${userId}`, permission);
      
      if (permission === 'granted') {
        new Notification('MS Tech Hive', {
          body: 'Thank you! Notifications have been successfully enabled.',
          icon: '/logo/tortoise.svg',
        });
      }
    } catch (error) {
      console.error('Error requesting notification permission:', error);
    } finally {
      setIsOpen(false);
    }
  };

  const handleDismiss = () => {
    localStorage.setItem(`notification_prompt_choice_${userId}`, 'dismissed');
    setIsOpen(false);
  };

  if (!isOpen) return null;

  return (
    <div className="fixed top-4 left-4 z-[99] max-w-sm w-full animate-in slide-in-from-left-4 fade-in duration-300">
      <div className="bg-zinc-900/95 border border-zinc-800 backdrop-blur-md shadow-2xl rounded-2xl p-4 sm:p-5 flex gap-4">
        <div className="flex-shrink-0">
          <div className="bg-yellow-500/10 p-2.5 rounded-xl border border-yellow-500/20">
            <Bell className="w-5 h-5 text-yellow-500 animate-bounce" />
          </div>
        </div>

        <div className="flex-1 space-y-3">
          <div>
            <h4 className="text-sm font-bold text-white flex items-center gap-2">
              Enable Notifications
            </h4>
            <p className="text-xs text-zinc-400 mt-1 leading-relaxed">
              Stay updated with real-time messages, tasks, and attendance updates directly on your device.
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            <button
              onClick={requestNotificationPermission}
              className="px-3.5 py-1.5 text-xs font-bold bg-yellow-500 text-black hover:bg-yellow-400 rounded-lg transition-colors shadow-md"
            >
              Allow
            </button>
            <button
              onClick={handleDismiss}
              className="px-3.5 py-1.5 text-xs font-semibold text-zinc-400 hover:text-white hover:bg-zinc-800 rounded-lg transition-colors border border-zinc-800"
            >
              Later
            </button>
          </div>
        </div>

        <button
          onClick={handleDismiss}
          className="text-zinc-500 hover:text-zinc-300 transition-colors p-1"
          aria-label="Close"
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}
