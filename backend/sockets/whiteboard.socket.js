/**
 * WhiteboardSocket — handles real-time diagram synchronisation.
 * Broadcasts diagram operations with granular operation types
 * so clients can apply minimal diffs instead of replacing full state.
 */
export class WhiteboardSocket {
  handleUpdate(io, socket, { projectId, diagram, operation }) {
    socket.to(projectId).emit('whiteboard:updated', {
      diagram,
      userId:    socket.user.userId,
      operation, // 'node-add' | 'node-move' | 'node-delete' | 'edge-add' | 'edge-delete' | 'full-replace'
    });
  }

  handleNodeMove(io, socket, { projectId, nodeId, position }) {
    // Lightweight event for drag-in-progress (no DB write, just visual sync)
    socket.to(projectId).emit('whiteboard:node-moving', {
      nodeId,
      position,
      userId: socket.user.userId,
    });
  }
}
