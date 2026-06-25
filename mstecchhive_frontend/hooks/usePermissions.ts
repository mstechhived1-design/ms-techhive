'use client';

import { useEffect } from 'react';

/**
 * usePermissions
 * Requests camera, geolocation, and notification permissions.
 * Uses Permission Query API to only request if permission is in 'prompt' state,
 * and uses sessionStorage to ensure we only prompt once per browser session
 * to prevent flickering/blinking.
 */
export function usePermissions() {
  useEffect(() => {
    if (typeof window === 'undefined') return;

    // Use session storage to ensure we only run this once per session
    const prompted = sessionStorage.getItem('mst_permissions_prompted');
    if (prompted) return;

    const requestAll = async () => {
      // Mark as prompted in session
      sessionStorage.setItem('mst_permissions_prompted', 'true');

      // Helper to check permission status using standard Permissions API
      const checkStatus = async (name: string): Promise<PermissionState | 'unknown'> => {
        try {
          if (navigator.permissions && navigator.permissions.query) {
            const status = await navigator.permissions.query({ name: name as PermissionName });
            return status.state;
          }
        } catch (e) {
          // standard query might fail on some platforms/permissions
        }
        return 'unknown';
      };

      // 1. Notification permission
      if ('Notification' in window) {
        if (Notification.permission === 'default') {
          try {
            await Notification.requestPermission();
          } catch (e) {
            console.warn('Notifications prompt failed:', e);
          }
        }
      }

      // 2. Geolocation permission (triggers prompt only if state is prompt or unknown)
      if ('geolocation' in navigator) {
        const geoStatus = await checkStatus('geolocation');
        if (geoStatus === 'prompt' || geoStatus === 'unknown') {
          navigator.geolocation.getCurrentPosition(
            () => {},
            () => {},
            { enableHighAccuracy: true, timeout: 5000 }
          );
        }
      }

      // 3. Camera permission (triggers prompt only if state is prompt or unknown)
      if ('mediaDevices' in navigator && 'getUserMedia' in navigator.mediaDevices) {
        const cameraStatus = await checkStatus('camera');
        if (cameraStatus === 'prompt' || cameraStatus === 'unknown') {
          try {
            const stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
            stream.getTracks().forEach((track) => track.stop());
          } catch (e) {
            // Permission denied or device busy/unavailable
          }
        }
      }
    };

    requestAll();
  }, []);
}
