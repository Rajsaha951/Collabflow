/**
 * SocketContext — provides a single shared socket connection for the entire app.
 *
 * Problem solved: previously App, Editor, and Whiteboard each called useSocket()
 * independently, creating 3 separate Socket.IO connections per user per project.
 * This caused:
 *  - Each user appearing 3x in presence list
 *  - project:join emitted 3 times
 *  - Unnecessary bandwidth and server load
 *
 * Solution: one socket at the Workspace level, shared via React context.
 */
import React, { createContext, useContext } from 'react';
import { useSocket } from '../hooks/useSocket.js';

const SocketContext = createContext(null);

export function SocketProvider({ projectId, accessToken, children }) {
  const socket = useSocket(projectId, accessToken);
  return (
    <SocketContext.Provider value={socket}>
      {children}
    </SocketContext.Provider>
  );
}

export function useSharedSocket() {
  const ctx = useContext(SocketContext);
  if (!ctx) throw new Error('useSharedSocket must be used inside SocketProvider');
  return ctx;
}
