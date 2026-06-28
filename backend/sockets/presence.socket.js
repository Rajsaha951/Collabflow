import { logger } from '../config/logger.js';

const COLORS = ['#3B82F6','#8B5CF6','#10B981','#F59E0B','#EF4444','#06B6D4','#EC4899','#F97316'];

/**
 * PresenceSocket — manages who is online in each project room.
 * Tracks join/leave, user metadata, colour assignment, current view.
 */
export class PresenceSocket {
  constructor() {
    // projectId → Map<socketId, UserMeta>
    this.rooms = new Map();
  }

  join(io, socket, projectId) {
    if (!this.rooms.has(projectId)) {
      this.rooms.set(projectId, new Map());
    }

    const room = this.rooms.get(projectId);
    const colorIdx = room.size % COLORS.length;

    const meta = {
      userId:      socket.user.userId,
      email:       socket.user.email,
      name:        socket.user.name || socket.user.email.split('@')[0],
      color:       COLORS[colorIdx],
      joinedAt:    new Date().toISOString(),
      currentView: 'editor',
    };

    room.set(socket.id, meta);

    // Full presence list → joining socket only
    socket.emit('presence:init', { users: this._serialize(room) });

    // New arrival → everyone else
    socket.to(projectId).emit('presence:joined', { socketId: socket.id, ...meta });

    logger.info(`[Presence] ${meta.email} joined ${projectId} (${room.size} online)`);
    return meta;
  }

  leave(io, socket, projectId) {
    const room = this.rooms.get(projectId);
    if (!room) return;

    const meta = room.get(socket.id);
    room.delete(socket.id);

    if (meta) {
      io.to(projectId).emit('presence:left', {
        socketId:  socket.id,
        userId:    meta.userId,
        lastSeen:  new Date().toISOString(),
      });
    }

    if (room.size === 0) {
      setTimeout(() => {
        if (this.rooms.get(projectId)?.size === 0) this.rooms.delete(projectId);
      }, 5 * 60 * 1000);
    }
  }

  updateView(io, socket, projectId, view) {
    const meta = this.rooms.get(projectId)?.get(socket.id);
    if (!meta) return;
    meta.currentView = view;
    socket.to(projectId).emit('presence:view-changed', {
      socketId: socket.id,
      userId:   meta.userId,
      view,
    });
  }

  getOnlineCount(projectId) {
    return this.rooms.get(projectId)?.size || 0;
  }

  getRoomUsers(projectId) {
    const room = this.rooms.get(projectId);
    return room ? this._serialize(room) : [];
  }

  _serialize(room) {
    return Array.from(room.entries()).map(([socketId, meta]) => ({ socketId, ...meta }));
  }
}
