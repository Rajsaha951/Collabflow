import React, { useState } from 'react';
import { X, Mail, Copy, Check, Loader, UserPlus, Link, Shield } from 'lucide-react';
import { projectsApi } from '../services/api.js';
import { ROLE_LABELS } from '../constants/index.js';

export default function ShareModal({ project, onClose }) {
  const [email, setEmail]         = useState('');
  const [role, setRole]           = useState('editor');
  const [loading, setLoading]     = useState(false);
  const [error, setError]         = useState('');
  const [joinUrl, setJoinUrl]     = useState('');
  const [copied, setCopied]       = useState(false);
  const [success, setSuccess]     = useState('');

  const invite = async (e) => {
    e.preventDefault();
    if (!email.trim()) return;
    setLoading(true);
    setError('');
    setSuccess('');
    try {
      const res = await projectsApi.invite(project._id, email.trim(), role);
      setJoinUrl(res.data.joinUrl);
      setSuccess(`Invite link generated for ${email}`);
      setEmail('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const copyLink = () => {
    navigator.clipboard.writeText(joinUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md shadow-2xl shadow-black/60">

        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div className="flex items-center gap-2">
            <UserPlus size={16} className="text-blue-400" />
            <h2 className="font-semibold text-slate-200">Share "{project.name}"</h2>
          </div>
          <button onClick={onClose} className="p-1 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300">
            <X size={16} />
          </button>
        </div>

        <div className="px-6 py-5 space-y-5">

          {/* Invite by email */}
          <form onSubmit={invite} className="space-y-3">
            <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wider">
              Invite by email
            </label>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Mail size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-500" />
                <input
                  type="email"
                  className="input pl-9 py-2 text-sm"
                  placeholder="colleague@example.com"
                  value={email}
                  onChange={e => setEmail(e.target.value)}
                  required
                />
              </div>
              <select
                value={role}
                onChange={e => setRole(e.target.value)}
                className="bg-surface-2 border border-border rounded-lg px-3 text-sm text-slate-300
                  focus:outline-none focus:border-blue-500 shrink-0"
              >
                <option value="viewer">Viewer</option>
                <option value="editor">Editor</option>
                <option value="admin">Admin</option>
              </select>
            </div>

            <button type="submit" disabled={loading || !email.trim()} className="btn-primary w-full justify-center py-2">
              {loading ? <Loader size={14} className="animate-spin" /> : <UserPlus size={14} />}
              {loading ? 'Generating link…' : 'Generate Invite Link'}
            </button>
          </form>

          {/* Role explanation */}
          <div className="bg-surface-2 rounded-lg p-3 space-y-1.5">
            <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Role Permissions</p>
            {[
              { role: 'viewer', icon: '👁', desc: 'Can read documents and whiteboard' },
              { role: 'editor', icon: '✏️', desc: 'Can edit content in real-time' },
              { role: 'admin',  icon: '🛡', desc: 'Can manage collaborators' },
            ].map(r => (
              <div key={r.role} className="flex items-center gap-2 text-xs">
                <span>{r.icon}</span>
                <span className="font-medium text-slate-400 w-12">{ROLE_LABELS[r.role]}</span>
                <span className="text-slate-600">{r.desc}</span>
              </div>
            ))}
          </div>

          {/* Error */}
          {error && (
            <p className="text-sm text-red-400 bg-red-400/10 border border-red-400/20 rounded-lg px-3 py-2">
              {error}
            </p>
          )}

          {/* Success + copy link */}
          {joinUrl && (
            <div className="space-y-2">
              <p className="text-xs text-emerald-400">{success}</p>
              <div className="flex items-center gap-2 bg-surface-2 border border-border rounded-lg p-2">
                <Link size={12} className="text-slate-500 shrink-0" />
                <p className="text-xs text-slate-400 flex-1 truncate">{joinUrl}</p>
                <button
                  onClick={copyLink}
                  className="shrink-0 p-1.5 rounded hover:bg-white/10 text-slate-500 hover:text-slate-200 transition-colors"
                >
                  {copied ? <Check size={13} className="text-emerald-400" /> : <Copy size={13} />}
                </button>
              </div>
              <p className="text-[11px] text-slate-600">
                Share this link with your collaborator. It expires in 7 days.
              </p>
            </div>
          )}

          {/* Current collaborators */}
          {project.collaborators?.length > 0 && (
            <div>
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">Current collaborators</p>
              <div className="space-y-1.5">
                {project.collaborators.map((c) => (
                  <div key={c.userId} className="flex items-center justify-between py-1.5 px-2 rounded-lg hover:bg-white/5">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-full bg-blue-600/40 flex items-center justify-center text-[10px] font-bold text-blue-300">
                        {(c.name || c.email || '?').slice(0, 2).toUpperCase()}
                      </div>
                      <div>
                        <p className="text-xs text-slate-300">{c.name || c.email}</p>
                        {c.name && <p className="text-[11px] text-slate-600">{c.email}</p>}
                      </div>
                    </div>
                    <span className="badge bg-blue-500/10 text-blue-400 text-[10px]">
                      {ROLE_LABELS[c.role] || c.role}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
