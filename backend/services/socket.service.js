import jwt from 'jsonwebtoken';
import { config } from '../config/index.js';
import { logger } from '../config/logger.js';

/**
 * SocketService — real-time collaboration engine
 *
 * Security: Every socket connection is authenticated via JWT
 * (passed as auth.token in the handshake). Unauthenticated
 * connections are rejected before any event handler fires.
 *
 * Features:
 *  - JWT handshake authentication
 *  - Version counter for optimistic concurrency (OT-lite)
 *  - Cursor/selection broadcasting per collaborator
 *  - Presence map with colour assignment
 *  - Typing indicators
 *  - Graceful room cleanup with 5-min TTL
 */
export class SocketService {
  constructor(io) {
    this.io = io;
    // roomId → { users: Map<socketId, UserMeta>, version: number, lastActivity: Date }
    this.rooms = new Map();
    this.COLORS = ['#3B82F6','#8B5CF6','#10B981','#F59E0B','#EF4444','#06B6D4','#EC4899'];
    this._setupAuth();
    this._setupHandlers();
  }

  // ─── Auth middleware on socket handshake ─────────────────────────────────

  _setupAuth() {
    this.io.use((socket, next) => {
      const token = socket.handshake.auth?.token;
      if (!token) return next(new Error('Authentication required'));

      try {
        const payload = jwt.verify(token, config.jwt.secret);
        socket.user = payload; // { userId, email }
        next();
      } catch {
        next(new Error('Invalid or expired token'));
      }
    });
  }

  // ─── Event handlers ──────────────────────────────────────────────────────

  _setupHandlers() {
    this.io.on('connection', (socket) => {
      logger.info(`Socket connected: ${socket.id} | user: ${socket.user.email}`);

      socket.on('join-project',   (d) => this._handleJoin(socket, d));
      socket.on('leave-project',  (d) => this._handleLeave(socket, d));
      socket.on('text-update',    (d) => this._handleTextUpdate(socket, d));
      socket.on('diagram-update', (d) => this._handleDiagramUpdate(socket, d));
      socket.on('cursor-update',  (d) => this._handleCursorUpdate(socket, d));
      socket.on('typing-start',   (d) => socket.to(d.projectId).emit('user-typing', { userId: socket.user.userId }));
      socket.on('typing-stop',    (d) => socket.to(d.projectId).emit('user-stopped-typing', { userId: socket.user.userId }));
      socket.on('disconnect',     ()  => this._handleDisconnect(socket));
    });
  }

  _handleJoin(socket, { projectId }) {
    socket.join(projectId);

    if (!this.rooms.has(projectId)) {
      this.rooms.set(projectId, { users: new Map(), version: 0, lastActivity: new Date() });
    }

    const room = this.rooms.get(projectId);
    const colorIdx = room.users.size % this.COLORS.length;
    const meta = {
      userId: socket.user.userId,
      email: socket.user.email,
      color: this.COLORS[colorIdx],
      joinedAt: new Date(),
    };

    room.users.set(socket.id, meta);
    room.lastActivity = new Date();

    // Send current state to the joining socket
    socket.emit('room-state', {
      version: room.version,
      users: this._serializeRoom(room),
    });

    // Announce to others
    socket.to(projectId).emit('user-joined', { socketId: socket.id, ...meta });
    logger.info(`${meta.email} joined project ${projectId} (${room.users.size} online)`);
  }

  _handleLeave(socket, { projectId }) {
    this._removeFromRoom(socket, projectId);
  }

  /**
   * Text update with optimistic concurrency control.
   * Client sends its local version; server rejects stale writes.
   */
  _handleTextUpdate(socket, { projectId, content, version }) {
    const room = this.rooms.get(projectId);
    if (!room) return;

    if (version !== undefined && version < room.version) {
      socket.emit('sync-required', { version: room.version });
      return;
    }

    room.version += 1;
    room.lastActivity = new Date();

    socket.to(projectId).emit('text-updated', {
      content,
      userId: socket.user.userId,
      version: room.version,
    });
  }

  _handleDiagramUpdate(socket, { projectId, diagram, operation }) {
    const room = this.rooms.get(projectId);
    if (!room) return;
    room.version += 1;
    room.lastActivity = new Date();
    socket.to(projectId).emit('diagram-updated', {
      diagram,
      userId: socket.user.userId,
      operation,
      version: room.version,
    });
  }

  _handleCursorUpdate(socket, { projectId, position, selection }) {
    const meta = this.rooms.get(projectId)?.users.get(socket.id);
    if (!meta) return;
    socket.to(projectId).emit('cursor-updated', {
      socketId: socket.id,
      userId: socket.user.userId,
      color: meta.color,
      position,
      selection,
    });
  }

  _handleDisconnect(socket) {
    for (const [projectId] of this.rooms) {
      if (this.rooms.get(projectId)?.users.has(socket.id)) {
        this._removeFromRoom(socket, projectId);
      }
    }
    logger.info(`Socket disconnected: ${socket.id}`);
  }

  // ─── Helpers ─────────────────────────────────────────────────────────────

  _removeFromRoom(socket, projectId) {
    const room = this.rooms.get(projectId);
    if (!room) return;
    const meta = room.users.get(socket.id);
    room.users.delete(socket.id);
    socket.leave(projectId);

    if (meta) {
      this.io.to(projectId).emit('user-left', { socketId: socket.id, userId: meta.userId });
    }

    if (room.users.size === 0) {
      setTimeout(() => {
        if (this.rooms.get(projectId)?.users.size === 0) this.rooms.delete(projectId);
      }, 5 * 60 * 1000);
    }
  }

  _serializeRoom(room) {
    return Array.from(room.users.entries()).map(([socketId, m]) => ({ socketId, ...m }));
  }

  getRoomInfo(projectId) {
    const room = this.rooms.get(projectId);
    if (!room) return null;
    return {
      projectId,
      onlineCount: room.users.size,
      version: room.version,
      lastActivity: room.lastActivity,
      users: this._serializeRoom(room),
    };
  }
}
