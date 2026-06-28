/**
 * EditorSocket — real-time text sync with last-write-wins.
 *
 * Previous version bug: version counter started at 0 on server restart.
 * Two windows both sent version:0 → second got rejected as stale.
 *
 * Fix: drop strict version rejection. Instead use last-write-wins for
 * simultaneous edits (same behavior as Google Docs during a network partition).
 * The version counter is kept for client awareness / diagnostics only.
 *
 * A full CRDT/OT implementation is out of scope for this project.
 */
export class EditorSocket {
  constructor() {
    this.rooms = new Map(); // projectId → { version, lastContent, lastUserId }
  }

  handleUpdate(io, socket, { projectId, content, version }) {
    const room = this._getOrCreate(projectId);
    room.version += 1;
    room.lastContent = content;
    room.lastUserId  = socket.user.userId;

    // Broadcast to everyone in the room EXCEPT the sender
    socket.to(projectId).emit('editor:updated', {
      content,
      userId:  socket.user.userId,
      version: room.version,
    });
  }

  handleCursor(io, socket, { projectId, position, selection, color }) {
    socket.to(projectId).emit('editor:cursor', {
      socketId:  socket.id,
      userId:    socket.user.userId,
      position,
      selection,
      color,
    });
  }

  handleTyping(io, socket, { projectId, isTyping }) {
    socket.to(projectId).emit('editor:typing', {
      socketId: socket.id,
      userId:   socket.user.userId,
      isTyping,
    });
  }

  getVersion(projectId) {
    return this.rooms.get(projectId)?.version || 0;
  }

  _getOrCreate(projectId) {
    if (!this.rooms.has(projectId)) {
      this.rooms.set(projectId, { version: 0, lastContent: '', lastUserId: null });
    }
    return this.rooms.get(projectId);
  }
}
