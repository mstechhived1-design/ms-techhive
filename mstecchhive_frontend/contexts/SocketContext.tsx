'use client';

import React, { createContext, useContext, useEffect, useState, useRef } from 'react';
import { io, Socket } from 'socket.io-client';
import { getSocketUrl, normalizeSocketUrl } from '@/lib/utils/socket';
import { logger } from '@/utils/logger';
import { env } from '@/lib/config/env';

interface SocketContextType {
  socket: Socket | null;
  isConnected: boolean;
}

const SocketContext = createContext<SocketContextType>({
  socket: null,
  isConnected: false,
});

export const useSocket = () => useContext(SocketContext);

export function SocketProvider({ children }: { children: React.ReactNode }) {
  const [socket, setSocket] = useState<Socket | null>(null);
  const [isConnected, setIsConnected] = useState(false);
  const socketRef = useRef<Socket | null>(null);
  const connectionAttemptedRef = useRef(false);

  useEffect(() => {
    // Only connect on client side
    if (typeof window === 'undefined') return;
    
    // Prevent multiple connection attempts
    if (connectionAttemptedRef.current) return;
    connectionAttemptedRef.current = true;

    // Check environment first (before getting socket URL)
    const hostname = window.location.hostname;
    const isLocalhost = hostname === 'localhost' || hostname === '127.0.0.1';
    const isVercelDomain = hostname.includes('.vercel.app') || hostname.includes('.vercel.sh');
    const isProduction = !isLocalhost;
    
    // Disable Socket.IO in production/serverless environments
    // Socket.IO requires persistent connections which serverless doesn't support
    if (isProduction || isVercelDomain) {
      logger.debug('ℹ️ Socket.IO disabled in production/serverless environment');
      logger.debug('Socket.IO requires persistent connections, which Vercel serverless functions do not support');
      // Set socket to null and return early
      setSocket(null);
      setIsConnected(false);
      return;
    }
    
    // Only proceed if we're in development (localhost)
    if (!isLocalhost) {
      logger.debug('ℹ️ Socket.IO disabled - not in localhost environment');
      setSocket(null);
      setIsConnected(false);
      return;
    }

    const socketUrl = getSocketUrl();
    
    // Don't connect if URL is empty or points to Vercel backend
    if (!socketUrl || socketUrl.trim() === '' || socketUrl.includes('.vercel.app') || socketUrl.includes('.vercel.sh')) {
      logger.debug('ℹ️ Socket.IO disabled - URL not configured or points to Vercel backend');
      setSocket(null);
      setIsConnected(false);
      return;
    }
    
    const normalizedSocketUrl = normalizeSocketUrl(socketUrl);
    
    logger.debug('🔌 Socket Configuration:', {
      socketUrl: normalizedSocketUrl,
      apiUrl: env.apiUrl,
      socketUrlEnv: env.socketUrl || 'not set',
      isProduction,
      isVercelDomain,
    });

    // Initialize socket connection (only in development/localhost)
    const newSocket = io(normalizedSocketUrl, {
      // Start with polling to avoid websocket handshake errors in some envs, then upgrade
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 3, // Reduced attempts to fail faster
      timeout: 10000, // Reduced timeout
      forceNew: false,
      withCredentials: true,
      autoConnect: true,
    });

    let hasConnectedOnce = false;

    newSocket.on('connect', () => {
      hasConnectedOnce = true;
      logger.debug('✅ Socket connected:', newSocket.id);
      setIsConnected(true);
    });

    newSocket.on('disconnect', (reason) => {
      if (hasConnectedOnce) {
        logger.debug('❌ Socket disconnected:', reason);
      }
      setIsConnected(false);
    });

    newSocket.on('connect_error', (error) => {
      // Check if we're in production/Vercel - if so, disable reconnection
      const hostname = window.location.hostname;
      const isVercelDomain = hostname.includes('.vercel.app') || hostname.includes('.vercel.sh');
      
      if (isVercelDomain) {
        // In Vercel, Socket.IO won't work - disable it immediately
        logger.debug('ℹ️ Socket.IO connection failed in Vercel (expected - serverless doesn\'t support Socket.IO)');
        newSocket.disconnect();
        setSocket(null);
        setIsConnected(false);
        return;
      }
      
      // Only log errors if we haven't connected yet
      // This prevents spam when the server is intentionally not running
      if (!hasConnectedOnce) {
        // Silently handle - socket will retry automatically
        // Only show error after multiple failed attempts
        if ((newSocket.io as any)._reconnecting) {
          logger.warn('⚠️ Socket connection failed. Retrying...');
        }
      }
      setIsConnected(false);
    });

    newSocket.on('reconnect', (attemptNumber) => {
      logger.debug('🔄 Socket reconnected after', attemptNumber, 'attempts');
      setIsConnected(true);
    });

    newSocket.on('reconnect_error', (error) => {
      // Silently handle reconnection errors
      logger.debug('🔄 Socket reconnection attempt failed');
    });

    newSocket.on('reconnect_failed', () => {
      logger.warn('⚠️ Socket reconnection failed. Socket features will be unavailable until the server is available.');
      setIsConnected(false);
    });

    setSocket(newSocket);
    socketRef.current = newSocket;

    return () => {
      connectionAttemptedRef.current = false;
      if (socketRef.current) {
        logger.debug('🔌 Disconnecting socket');
        socketRef.current.disconnect();
        socketRef.current = null;
      }
      setSocket(null);
      setIsConnected(false);
    };
  }, []); // Only run once on mount

  return (
    <SocketContext.Provider value={{ socket, isConnected }}>
      {children}
    </SocketContext.Provider>
  );
}
