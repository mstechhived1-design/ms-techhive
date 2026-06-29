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

    const socketUrl = getSocketUrl();
    
    // Don't connect if URL is empty
    if (!socketUrl || socketUrl.trim() === '') {
      logger.debug('ℹ️ Socket.IO disabled - URL not configured');
      setSocket(null);
      setIsConnected(false);
      return;
    }
    
    const normalizedSocketUrl = normalizeSocketUrl(socketUrl);
    
    logger.debug('🔌 Socket Configuration:', {
      socketUrl: normalizedSocketUrl,
      apiUrl: env.apiUrl,
      socketUrlEnv: env.socketUrl || 'not set',
    });

    // Initialize socket connection
    const newSocket = io(normalizedSocketUrl, {
      // Start with polling to avoid websocket handshake errors in some envs, then upgrade
      transports: ['polling', 'websocket'],
      reconnection: true,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      reconnectionAttempts: 5,
      timeout: 10000,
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
      // Only log errors if we haven't connected yet
      if (!hasConnectedOnce) {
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
