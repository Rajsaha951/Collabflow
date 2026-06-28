import React, { useState, useEffect, useCallback } from 'react';
import { FolderPlus, Trash2, Search, Loader, FolderOpen, RefreshCw } from 'lucide-react';
import { projectsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function ProjectList({ onSelectProject, currentProjectId }) {
  const { user } = useAuth();
  const [projects, setProjects]   = useState([]);
  const [search, setSearch]       = useState('');
  const [newName, setNewName]     = useState('');
  const [loading, setLoading]     = useState(true);
  const [creating, setCreating]   = useState(false);
  const [deletingId, setDeletingId] = useState(null);
  const [error, setError]         = useState('');

  const fetchProjects = useCallback(async () => {
    try {
      setLoading(true);
      setError('');
      const res = await projectsApi.getAll({ search });
      setProjects(res.projects || []);
    } catch (e) {
      setError('Failed to load projects');
    } finally {
      setLoading(false);
    }
  }, [search]);

  useEffect(() => {
    const t = setTimeout(fetchProjects, search ? 300 : 0);
    return () => clearTimeout(t);
  }, [fetchProjects]);

  const createProject = async () => {
    if (!newName.trim()) return;
    setCreating(true);
    try {
      const res = await projectsApi.create({
        name: newName.trim(),
        content: `# ${newName.trim()}\n\nStart writing here...`,
      });
      setNewName('');
      setProjects(prev => [res.data, ...prev]);
    } catch (e) {
      setError(e.message);
    } finally {
      setCreating(false);
    }
  };

  const deleteProject = async (e, id) => {
    e.stopPropagation();
    if (!confirm('Delete this project? This cannot be undone.')) return;
    setDeletingId(id);
    try {
      await projectsApi.delete(id);
      setProjects(prev => prev.filter(p => p._id !== id));
    } catch (e) {
      setError(e.message);
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="flex flex-col h-full">
      <div className="px-4 pt-4 pb-3 border-b border-border space-y-3">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold text-slate-500 uppercase tracking-wider">Projects</span>
          <button onClick={fetchProjects} className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors">
            <RefreshCw size={13} />
          </button>
        </div>

        <div className="relative">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-500" />
          <input className="input pl-8 py-1.5 text-xs" placeholder="Search projects…"
            value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>

        <div className="flex gap-2">
          <input className="input flex-1 py-1.5 text-xs" placeholder="New project name…"
            value={newName} onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && createProject()} />
          <button onClick={createProject} disabled={creating || !newName.trim()} className="btn-primary px-2.5 py-1.5 shrink-0">
            {creating ? <Loader size={14} className="animate-spin" /> : <FolderPlus size={14} />}
          </button>
        </div>

        {error && <p className="text-xs text-red-400 bg-red-400/10 rounded px-2 py-1">{error}</p>}
      </div>

      <div className="flex-1 overflow-y-auto py-2 px-2 space-y-1">
        {loading ? (
          <div className="flex items-center justify-center h-24 text-slate-600">
            <Loader size={18} className="animate-spin" />
          </div>
        ) : projects.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-32 text-slate-600 text-xs text-center gap-2">
            <FolderOpen size={24} className="opacity-40" />
            <span>{search ? 'No projects match your search' : 'No projects yet — create one above'}</span>
          </div>
        ) : (
          projects.map((project) => {
            const isActive = project._id === currentProjectId;
            const isOwner  = project.owner === user?._id;
            return (
              <div key={project._id} onClick={() => onSelectProject(project)}
                className={`group flex items-start justify-between gap-2 px-3 py-2.5 rounded-lg
                  cursor-pointer transition-all duration-100
                  ${isActive
                    ? 'bg-blue-600/15 border border-blue-600/30'
                    : 'hover:bg-white/5 border border-transparent'}`}>
                <div className="min-w-0 flex-1">
                  <p className={`text-sm font-medium truncate ${isActive ? 'text-blue-300' : 'text-slate-300'}`}>
                    {project.name}
                  </p>
                  <div className="flex items-center gap-2 mt-0.5">
                    <p className="text-[11px] text-slate-600">
                      {new Date(project.updatedAt).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
                    </p>
                    {!isOwner && (
                      <span className="badge bg-purple-500/10 text-purple-400 text-[10px]">shared</span>
                    )}
                  </div>
                </div>
                {isOwner && (
                  <button onClick={(e) => deleteProject(e, project._id)} disabled={!!deletingId}
                    className="opacity-0 group-hover:opacity-100 shrink-0 p-1 rounded hover:bg-red-500/20 text-slate-500 hover:text-red-400 transition-all">
                    {deletingId === project._id
                      ? <Loader size={13} className="animate-spin" />
                      : <Trash2 size={13} />}
                  </button>
                )}
              </div>
            );
          })
        )}
      </div>

      <div className="px-4 py-2.5 border-t border-border">
        <p className="text-[11px] text-slate-600">{projects.length} project{projects.length !== 1 ? 's' : ''}</p>
      </div>
    </div>
  );
}
