'use client';

import { useEffect } from 'react';

/**
 * usePermissions
 * Requests camera, geolocation, and notification permissions as soon as
 * this hook is mounted (i.e. once the user reaches a protected page after login).
 * Permission dialogs are shown at most once – browsers remember the answer.
 */
export function usePermissions() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // 1. Notification permission
    if ('Notification' in window && Notification.permission === 'default') {
      Notification.requestPermission().catch(() => {
        // User dismissed – that's fine
      });
    }

    // 2. Geolocation permission (triggers the browser prompt)
    if ('geolocation' in navigator) {
      navigator.geolocation.getCurrentPosition(
        () => {
          // Permission granted – coordinates available
        },
        () => {
          // Permission denied or unavailable – silent
        },
        { enableHighAccuracy: true, timeout: 10000 }
      );
    }

    // 3. Camera + Microphone permission
    if ('mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices) {
      navigator.mediaDevices
        .getUserMedia({ video: true, audio: false })
        .then((stream) => {
          // Stop all tracks immediately – we just needed the prompt
          stream.getTracks().forEach((track) => track.stop());
        })
        .catch(() => {
          // Permission denied or device unavailable – silent
        });
    }
  }, []);
}
