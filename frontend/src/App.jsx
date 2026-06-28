import React, { useState, useCallback } from 'react';
import { FileText, Share2, Sparkles, Activity, Menu, X, Wifi, WifiOff, LogOut, Users } from 'lucide-react';
import { useAuth } from './context/AuthContext.jsx';
import { SocketProvider, useSharedSocket } from './context/SocketContext.jsx';
import AuthPage from './components/AuthPage.jsx';
import ProjectList from './components/ProjectList.jsx';
import Editor from './components/Editor.jsx';
import Whiteboard from './components/Whiteboard.jsx';
import AIChat from './components/AIChat.jsx';
import ActivityFeed from './components/ActivityFeed.jsx';
import PresenceAvatars from './components/PresenceAvatars.jsx';
import ShareModal from './components/ShareModal.jsx';
import JoinPage from './pages/JoinPage.jsx';
import { initials } from './utils/index.js';

const TABS = [
  { id: 'editor',     label: 'Editor',       icon: FileText  },
  { id: 'whiteboard', label: 'Whiteboard',   icon: Share2    },
  { id: 'ai',         label: 'AI Assistant', icon: Sparkles  },
  { id: 'activity',   label: 'Activity',     icon: Activity  },
];

function getJoinToken() {
  const match = window.location.pathname.match(/^\/join\/([a-f0-9]{64})$/);
  return match ? match[1] : null;
}

// Inner workspace — reads shared socket from context
function WorkspaceUI({ currentProject, onSelectProject, onUpdateProject }) {
  const { user, logout } = useAuth();
  const [activeTab, setActiveTab]     = useState('editor');
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [shareOpen, setShareOpen]     = useState(false);

  const { connected, onlineUsers } = useSharedSocket();

  const handleSelectProject = useCallback((p) => {
    onSelectProject(p);
    setActiveTab('editor');
  }, [onSelectProject]);

  // Keep currentProject.content in sync so tab-switching never loses edits
  const handleEditorSave = useCallback((content) => {
    onUpdateProject({ content });
  }, [onUpdateProject]);

  const isOwnerOrAdmin = currentProject &&
    (currentProject.owner === user?._id ||
     currentProject.collaborators?.some(c => c.userId === user?._id && ['owner','admin'].includes(c.role)));

  return (
    <div className="flex h-screen overflow-hidden bg-surface text-slate-200">

      {/* ── Sidebar ─────────────────────────────────────────── */}
      <aside className={`flex-shrink-0 flex flex-col bg-surface-1 border-r border-border
        transition-all duration-300 overflow-hidden ${sidebarOpen ? 'w-72' : 'w-0'}`}>

        <div className="flex items-center justify-between px-4 py-3 border-b border-border">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
              <span className="text-xs font-bold text-white">CF</span>
            </div>
            <span className="font-semibold text-slate-100 tracking-tight">CollabFlow</span>
          </div>
          <button onClick={() => setSidebarOpen(false)}
            className="p-1 rounded-md hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors">
            <X size={16} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto">
          <ProjectList
            onSelectProject={handleSelectProject}
            currentProjectId={currentProject?._id}
          />
        </div>

        <div className="px-4 py-3 border-t border-border flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center
              text-xs font-bold text-white" style={{ backgroundColor: user?.avatarColor || '#3b82f6' }}>
              {initials(user?.name, user?.email)}
            </div>
            <div className="min-w-0">
              <p className="text-xs font-medium text-slate-300 truncate">{user?.name}</p>
              <p className="text-[11px] text-slate-600 truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={logout} title="Sign out"
            className="p-1.5 rounded-md hover:bg-white/5 text-slate-600 hover:text-slate-400 transition-colors flex-shrink-0">
            <LogOut size={14} />
          </button>
        </div>
      </aside>

      {/* ── Main ────────────────────────────────────────────── */}
      <div className="flex-1 flex flex-col min-w-0">

        <header className="flex-shrink-0 flex items-center justify-between px-4 py-2.5 bg-surface-1 border-b border-border gap-2">
          <div className="flex items-center gap-2 min-w-0">
            {!sidebarOpen && (
              <>
                <button onClick={() => setSidebarOpen(true)}
                  className="p-1.5 rounded-md hover:bg-white/5 text-slate-400 hover:text-slate-200 transition-colors shrink-0">
                  <Menu size={18} />
                </button>
                <div className="flex items-center gap-1.5 mr-1 shrink-0">
                  <div className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                    <span className="text-[10px] font-bold text-white">CF</span>
                  </div>
                </div>
              </>
            )}
            {currentProject && (
              <div className="flex items-center gap-1.5 text-sm min-w-0">
                <span className="text-slate-500 shrink-0">/</span>
                <span className="text-slate-300 font-medium truncate">{currentProject.name}</span>
              </div>
            )}
          </div>

          <nav className="flex items-center gap-1 bg-surface-2 rounded-lg p-1 shrink-0">
            {TABS.map(({ id, label, icon: Icon }) => (
              <button key={id} onClick={() => setActiveTab(id)} disabled={!currentProject}
                title={label}
                className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium
                  transition-all disabled:opacity-40 disabled:cursor-not-allowed
                  ${activeTab === id
                    ? id === 'ai'       ? 'bg-purple-600 text-white'
                    : id === 'activity' ? 'bg-teal-600 text-white'
                    : 'bg-blue-600 text-white'
                    : 'text-slate-400 hover:text-slate-200 hover:bg-white/5'}`}>
                <Icon size={13} />
                <span className="hidden md:inline">{label}</span>
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-2 shrink-0">
            {currentProject && isOwnerOrAdmin && (
              <button
                onClick={() => setShareOpen(true)}
                className="btn-ghost text-xs py-1.5 px-2.5 text-slate-400 hover:text-slate-200"
                title="Share project"
              >
                <Users size={13} /> <span className="hidden sm:inline">Share</span>
              </button>
            )}
            {currentProject && <PresenceAvatars users={onlineUsers} />}
            <div className={`flex items-center gap-1 text-xs font-medium ${connected ? 'text-emerald-400' : 'text-slate-500'}`}>
              {connected ? <Wifi size={12} /> : <WifiOff size={12} />}
              <span className="hidden sm:inline">{connected ? 'Live' : 'Offline'}</span>
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-hidden">
          {!currentProject ? (
            <div className="h-full flex flex-col items-center justify-center text-center p-8 select-none">
              <div className="w-16 h-16 rounded-2xl bg-gradient-to-br from-blue-500/20 to-purple-600/20
                border border-blue-500/20 flex items-center justify-center mb-6">
                <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-blue-500 to-purple-600 flex items-center justify-center">
                  <span className="text-sm font-bold text-white">CF</span>
                </div>
              </div>
              <h2 className="text-xl font-semibold text-slate-200 mb-2">Welcome to CollabFlow</h2>
              <p className="text-slate-500 text-sm max-w-sm leading-relaxed">
                Select or create a project from the sidebar. Share the project to collaborate in real-time.
              </p>
            </div>
          ) : (
            <>
              {activeTab === 'editor'     && <Editor projectId={currentProject._id} initialContent={currentProject.content} onSave={handleEditorSave} />}
              {activeTab === 'whiteboard' && <Whiteboard projectId={currentProject._id} initialDiagram={currentProject.diagram} />}
              {activeTab === 'ai'         && <AIChat projectId={currentProject._id} projectContent={currentProject.content} />}
              {activeTab === 'activity'   && <ActivityFeed projectId={currentProject._id} />}
            </>
          )}
        </main>
      </div>

      {shareOpen && currentProject && (
        <ShareModal
          project={currentProject}
          onClose={() => setShareOpen(false)}
        />
      )}
    </div>
  );
}

// Workspace — owns project state and provides ONE socket via SocketProvider
function Workspace() {
  const { accessToken } = useAuth();
  const [currentProject, setCurrentProject] = useState(null);

  const handleUpdateProject = useCallback((updates) => {
    setCurrentProject(prev => prev ? { ...prev, ...updates } : prev);
  }, []);

  return (
    <SocketProvider projectId={currentProject?._id} accessToken={accessToken}>
      <WorkspaceUI
        currentProject={currentProject}
        onSelectProject={setCurrentProject}
        onUpdateProject={handleUpdateProject}
      />
    </SocketProvider>
  );
}

export default function App() {
  const { user, loading } = useAuth();
  const joinToken = getJoinToken();

  if (loading) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (joinToken) {
    if (!user) return <AuthPage />;
    return (
      <JoinPage
        token={joinToken}
        onJoined={() => { window.history.pushState({}, '', '/'); window.location.reload(); }}
      />
    );
  }

  return user ? <Workspace /> : <AuthPage />;
}
