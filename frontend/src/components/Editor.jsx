import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Save, AlignLeft, Clock, Users, Wifi, WifiOff } from 'lucide-react';
import { useSharedSocket } from '../context/SocketContext.jsx';
import { projectsApi } from '../services/api.js';
import { SOCKET_EVENTS } from '../constants/index.js';

const AUTOSAVE_MS = 1500;

export default function Editor({ projectId, initialContent, onSave }) {
  const [content, setContent]         = useState(initialContent || '');
  const [saveStatus, setSaveStatus]   = useState('saved');
  const [lastSaved, setLastSaved]     = useState(null);
  const [typingUsers, setTypingUsers] = useState([]);

  const saveTimerRef   = useRef(null);
  const typingTimerRef = useRef(null);

  // Track whether the current change came from a remote socket event.
  const isRemoteRef = useRef(false);

  // Use the shared socket — no new connection created here
  const { emit, on, connected } = useSharedSocket();

  // ── Socket: receive remote changes ──────────────────────────────────────
  useEffect(() => {
    const offUpdated = on(SOCKET_EVENTS.EDITOR_UPDATED, ({ content: remote }) => {
      isRemoteRef.current = true;
      setContent(remote);
      setTimeout(() => { isRemoteRef.current = false; }, 0);
    });

    const offTyping = on(SOCKET_EVENTS.EDITOR_TYPING, ({ userId, isTyping }) => {
      setTypingUsers(prev =>
        isTyping
          ? [...prev.filter(u => u !== userId), userId]
          : prev.filter(u => u !== userId)
      );
    });

    return () => { offUpdated?.(); offTyping?.(); };
  }, [on]);

  // ── Announce view for presence ───────────────────────────────────────────
  useEffect(() => {
    if (connected) {
      emit(SOCKET_EVENTS.PRESENCE_VIEW_CHANGE, { projectId, view: 'editor' });
    }
  }, [connected, emit, projectId]);

  // ── Reset content when project changes ───────────────────────────────────
  useEffect(() => {
    setContent(initialContent || '');
    setSaveStatus('saved');
    setLastSaved(null);
    setTypingUsers([]);
  }, [projectId, initialContent]);

  // ── Save to DB ───────────────────────────────────────────────────────────
  const save = useCallback(async (value) => {
    if (value === undefined || value === null) return;
    setSaveStatus('saving');
    try {
      await projectsApi.update(projectId, { content: value });
      setSaveStatus('saved');
      setLastSaved(new Date());
      onSave?.(value); // notify App to update currentProject.content
    } catch (err) {
      console.error('[Editor] Save error:', err.message);
      setSaveStatus('error');
      setTimeout(() => save(value), 3000);
    }
  }, [projectId]);

  // ── Handle keystroke ─────────────────────────────────────────────────────
  const handleChange = useCallback((e) => {
    const value = e.target.value;
    setContent(value);

    if (isRemoteRef.current) return;

    setSaveStatus('unsaved');

    emit(SOCKET_EVENTS.EDITOR_UPDATE, { projectId, content: value });

    emit(SOCKET_EVENTS.EDITOR_TYPING, { projectId, isTyping: true });
    clearTimeout(typingTimerRef.current);
    typingTimerRef.current = setTimeout(() => {
      emit(SOCKET_EVENTS.EDITOR_TYPING, { projectId, isTyping: false });
    }, 1500);

    clearTimeout(saveTimerRef.current);
    saveTimerRef.current = setTimeout(() => save(value), AUTOSAVE_MS);
  }, [emit, projectId, save]);

  // Cleanup
  useEffect(() => () => {
    clearTimeout(saveTimerRef.current);
    clearTimeout(typingTimerRef.current);
  }, []);

  const words = content.trim() ? content.trim().split(/\s+/).length : 0;
  const chars  = content.length;

  const STATUS = {
    saved:   { label: 'Saved',     cls: 'text-emerald-400' },
    saving:  { label: 'Saving…',   cls: 'text-blue-400'    },
    unsaved: { label: 'Unsaved',   cls: 'text-amber-400'   },
    error:   { label: 'Retrying…', cls: 'text-red-400'     },
  };
  const st = STATUS[saveStatus];

  return (
    <div className="flex flex-col h-full bg-surface">

      {/* ── Toolbar ───────────────────────────────────────────────────── */}
      <div className="flex-shrink-0 flex items-center justify-between px-6 py-2
                      bg-surface-1 border-b border-border text-xs">

        <div className="flex items-center gap-5 text-slate-500">
          <span className="flex items-center gap-1.5">
            <AlignLeft size={12} />
            {words} words · {chars} chars
          </span>

          {lastSaved && (
            <span className="flex items-center gap-1.5">
              <Clock size={12} />
              Saved {lastSaved.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
            </span>
          )}

          {typingUsers.length > 0 && (
            <span className="flex items-center gap-1.5 text-purple-400">
              <Users size={12} />
              {typingUsers.length === 1 ? '1 person' : `${typingUsers.length} people`} typing…
            </span>
          )}
        </div>

        <div className="flex items-center gap-4">
          <span className={`flex items-center gap-1 font-medium ${connected ? 'text-emerald-500' : 'text-slate-600'}`}>
            {connected ? <Wifi size={11} /> : <WifiOff size={11} />}
            {connected ? 'Live' : 'Reconnecting…'}
          </span>

          <span className={`flex items-center gap-1.5 font-medium ${st.cls}`}>
            <Save size={11} />
            {st.label}
          </span>
        </div>
      </div>

      {/* ── Writing area ──────────────────────────────────────────────── */}
      <div className="flex-1 overflow-auto">
        <textarea
          value={content}
          onChange={handleChange}
          placeholder={[
            '# Start writing…',
            '',
            'This document syncs instantly with all collaborators.',
            'Changes are autosaved every 1.5 seconds.',
            '',
            'Tips:',
            '  • Switch to AI Assistant for suggestions',
            '  • Use Whiteboard for diagrams',
          ].join('\n')}
          spellCheck
          className="w-full h-full min-h-full resize-none bg-transparent text-slate-200
            text-sm leading-7 px-12 py-8 focus:outline-none placeholder-slate-700"
          style={{ fontFamily: "'JetBrains Mono', 'Fira Code', monospace" }}
        />
      </div>
    </div>
  );
}
