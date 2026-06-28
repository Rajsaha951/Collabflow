import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { logger } from '../config/logger.js';
import { PresenceSocket } from './presence.socket.js';
import { EditorSocket }   from './editor.socket.js';
import { WhiteboardSocket } from './whiteboard.socket.js';

/**
 * initSockets(io)
 *
 * Single entry point for all Socket.IO logic.
 * Wires JWT auth middleware + delegates events to dedicated modules:
 *
 *   PresenceSocket   — join/leave/view-change tracking
 *   EditorSocket     — text sync, cursor, typing indicator
 *   WhiteboardSocket — diagram sync, node-move
 *
 * Returns a getRoomInfo helper used by the REST /api/rooms/:id endpoint.
 */
export function initSockets(io) {
  const presence   = new PresenceSocket();
  const editor     = new EditorSocket();
  const whiteboard = new WhiteboardSocket();

  // ── JWT handshake auth ────────────────────────────────────────────────────
  io.use((socket, next) => {
    const token = socket.handshake.auth?.token;
    if (!token) return next(new Error('Authentication required'));
    try {
      socket.user = jwt.verify(token, config.jwt.secret);
      next();
    } catch {
      next(new Error('Invalid or expired token'));
    }
  });

  // ── Connection ────────────────────────────────────────────────────────────
  io.on('connection', (socket) => {
    logger.info(`[Socket] Connected: ${socket.id} | ${socket.user.email}`);

    // Track which project this socket is currently in (for disconnect cleanup)
    let activeProjectId = null;

    // ── Presence ─────────────────────────────────────────────────────────
    socket.on('project:join', ({ projectId }) => {
      socket.join(projectId);
      activeProjectId = projectId;
      presence.join(io, socket, projectId);
    });

    socket.on('project:leave', ({ projectId }) => {
      presence.leave(io, socket, projectId);
      socket.leave(projectId);
      if (activeProjectId === projectId) activeProjectId = null;
    });

    socket.on('presence:view-change', ({ projectId, view }) => {
      presence.updateView(io, socket, projectId, view);
    });

    // ── Editor ───────────────────────────────────────────────────────────
    socket.on('editor:update',  (data) => editor.handleUpdate(io, socket, data));
    socket.on('editor:cursor',  (data) => editor.handleCursor(io, socket, data));
    socket.on('editor:typing',  (data) => editor.handleTyping(io, socket, data));

    // ── Whiteboard ───────────────────────────────────────────────────────
    socket.on('whiteboard:update',     (data) => whiteboard.handleUpdate(io, socket, data));
    socket.on('whiteboard:node-move',  (data) => whiteboard.handleNodeMove(io, socket, data));

    // ── Disconnect ───────────────────────────────────────────────────────
    socket.on('disconnect', () => {
      if (activeProjectId) presence.leave(io, socket, activeProjectId);
      logger.info(`[Socket] Disconnected: ${socket.id}`);
    });
  });

  // ── Public helper for /api/rooms/:id ─────────────────────────────────────
  return {
    getRoomInfo: (projectId) => ({
      projectId,
      onlineCount: presence.getOnlineCount(projectId),
      users:       presence.getRoomUsers(projectId),
      editorVersion: editor.getVersion(projectId),
    }),
  };
}
