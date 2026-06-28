import { useEffect, useRef, useCallback, useState } from 'react';
import io from 'socket.io-client';
import { API_URL, SOCKET_EVENTS } from '../constants/index.js';

/**
 * useSocket — stable, reconnection-safe socket hook.
 *
 * Returns { connected, onlineUsers, emit, on } regardless of whether
 * projectId/accessToken are set — callers don't need to guard.
 */
export function useSocket(projectId, accessToken) {
  const socketRef    = useRef(null);
  const registryRef  = useRef(new Map());
  const [connected, setConnected]     = useState(false);
  const [onlineUsers, setOnlineUsers] = useState([]);

  useEffect(() => {
    // Don't connect if we don't have both required values
    if (!projectId || !accessToken) {
      setConnected(false);
      setOnlineUsers([]);
      return;
    }

    const socket = io(API_URL, {
      auth: { token: accessToken },
      transports: ['websocket', 'polling'],
      reconnection: true,
      reconnectionAttempts: 10,
      reconnectionDelay: 1000,
      reconnectionDelayMax: 5000,
      timeout: 10000,
    });

    socketRef.current = socket;

    const bindRegistered = () => {
      registryRef.current.forEach((handlers, event) => {
        handlers.forEach(h => {
          socket.off(event, h);
          socket.on(event, h);
        });
      });
    };

    socket.on('connect', () => {
      setConnected(true);
      socket.emit(SOCKET_EVENTS.PROJECT_JOIN, { projectId });
      bindRegistered();
    });

    socket.on('connect_error', (err) => {
      console.error('[Socket] Connection error:', err.message);
      setConnected(false);
    });

    socket.on('disconnect', (reason) => {
      setConnected(false);
      // If server kicked us (auth expired), don't auto-reconnect —
      // the user needs to refresh their token first. Let the app handle it.
      if (reason === 'io server disconnect') {
        console.warn('[Socket] Server disconnected us — likely auth expired');
        // Don't call socket.connect() here; it would reconnect with stale token
      }
    });

    // Presence events — owned here so components don't need to handle them
    socket.on(SOCKET_EVENTS.PRESENCE_INIT, ({ users }) => setOnlineUsers(users));
    socket.on(SOCKET_EVENTS.PRESENCE_JOINED, (u) =>
      setOnlineUsers(p => [...p.filter(x => x.socketId !== u.socketId), u])
    );
    socket.on(SOCKET_EVENTS.PRESENCE_LEFT, ({ socketId }) =>
      setOnlineUsers(p => p.filter(x => x.socketId !== socketId))
    );
    socket.on(SOCKET_EVENTS.PRESENCE_VIEW_CHANGED, ({ socketId, view }) =>
      setOnlineUsers(p => p.map(u => u.socketId === socketId ? { ...u, currentView: view } : u))
    );

    if (socket.connected) bindRegistered();

    return () => {
      socket.emit(SOCKET_EVENTS.PROJECT_LEAVE, { projectId });
      socket.removeAllListeners();
      socket.disconnect();
      socketRef.current = null;
      setConnected(false);
      setOnlineUsers([]);
    };
  }, [projectId, accessToken]);

  /**
   * on(event, handler) — register a persistent listener.
   * Safe to call before connection. Returns cleanup fn.
   */
  const on = useCallback((event, handler) => {
    if (!registryRef.current.has(event)) {
      registryRef.current.set(event, new Set());
    }
    registryRef.current.get(event).add(handler);

    if (socketRef.current?.connected) {
      socketRef.current.off(event, handler);
      socketRef.current.on(event, handler);
    }

    return () => {
      registryRef.current.get(event)?.delete(handler);
      socketRef.current?.off(event, handler);
    };
  }, []);

  const emit = useCallback((event, data) => {
    if (socketRef.current?.connected) {
      socketRef.current.emit(event, data);
    }
  }, []);

  return { connected, onlineUsers, emit, on };
}
