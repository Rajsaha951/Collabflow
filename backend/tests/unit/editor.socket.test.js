import { EditorSocket } from '../../sockets/editor.socket.js';

describe('EditorSocket', () => {
  let editor, io, socket;

  beforeEach(() => {
    editor = new EditorSocket();
    io = {};
    socket = {
      user: { userId: 'u1', email: 'u1@test.com' },
      to: jest.fn().mockReturnThis(),
      emit: jest.fn(),
    };
    socket.to.mockReturnValue({ emit: jest.fn() });
  });

  describe('handleUpdate', () => {
    it('broadcasts update and increments version', () => {
      const toEmit = jest.fn();
      socket.to = jest.fn().mockReturnValue({ emit: toEmit });

      editor.handleUpdate(io, socket, { projectId: 'p1', content: 'hello', version: 0 });

      expect(toEmit).toHaveBeenCalledWith('editor:updated', expect.objectContaining({
        content: 'hello', version: 1,
      }));
    });

    it('emits sync-required for stale version', () => {
      // Server is at version 5, client sends version 2
      editor.versions.set('p1', { version: 5 });
      editor.handleUpdate(io, socket, { projectId: 'p1', content: 'stale', version: 2 });
      expect(socket.emit).toHaveBeenCalledWith('editor:sync-required', { serverVersion: 5 });
    });

    it('accepts update when version matches', () => {
      const toEmit = jest.fn();
      socket.to = jest.fn().mockReturnValue({ emit: toEmit });
      editor.versions.set('p1', { version: 3 });

      editor.handleUpdate(io, socket, { projectId: 'p1', content: 'ok', version: 3 });
      expect(toEmit).toHaveBeenCalledWith('editor:updated', expect.objectContaining({ version: 4 }));
    });

    it('getVersion returns 0 for unknown project', () => {
      expect(editor.getVersion('unknown')).toBe(0);
    });
  });
});
