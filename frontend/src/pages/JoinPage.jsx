import React, { useState, useEffect } from 'react';
import { Loader, CheckCircle, XCircle, LogIn } from 'lucide-react';
import { projectsApi } from '../services/api.js';
import { useAuth } from '../context/AuthContext.jsx';

/**
 * JoinPage — handles /join/:token route.
 * If user is not logged in, shows login prompt first.
 * Then POSTs to /api/projects/join/:token to accept the invite.
 */
export default function JoinPage({ token, onJoined }) {
  const { user } = useAuth();
  const [status, setStatus]   = useState('idle'); // 'idle' | 'joining' | 'success' | 'error'
  const [error, setError]     = useState('');
  const [project, setProject] = useState(null);

  useEffect(() => {
    if (user && status === 'idle') joinProject();
  }, [user]);

  const joinProject = async () => {
    setStatus('joining');
    setError('');
    try {
      const res = await projectsApi.joinByToken(token);
      setProject(res.data);
      setStatus('success');
      setTimeout(() => onJoined?.(res.data), 1500);
    } catch (e) {
      setStatus('error');
      setError(e.message);
    }
  };

  if (!user) {
    return (
      <div className="min-h-screen bg-surface flex items-center justify-center p-4">
        <div className="card p-8 max-w-sm w-full text-center space-y-4">
          <LogIn size={32} className="text-blue-400 mx-auto" />
          <h2 className="text-lg font-semibold text-slate-200">Sign in to join</h2>
          <p className="text-sm text-slate-500">You need to be signed in to accept this invitation.</p>
          <p className="text-xs text-slate-600">
            After signing in you'll be redirected back to accept the invite.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-surface flex items-center justify-center p-4">
      <div className="card p-8 max-w-sm w-full text-center space-y-4">
        {status === 'joining' && (
          <>
            <Loader size={32} className="text-blue-400 mx-auto animate-spin" />
            <h2 className="text-lg font-semibold text-slate-200">Joining project…</h2>
          </>
        )}
        {status === 'success' && (
          <>
            <CheckCircle size={32} className="text-emerald-400 mx-auto" />
            <h2 className="text-lg font-semibold text-slate-200">You're in!</h2>
            <p className="text-sm text-slate-500">
              You've joined <strong className="text-slate-300">{project?.name}</strong>.
              Redirecting…
            </p>
          </>
        )}
        {status === 'error' && (
          <>
            <XCircle size={32} className="text-red-400 mx-auto" />
            <h2 className="text-lg font-semibold text-slate-200">Invite failed</h2>
            <p className="text-sm text-red-400">{error}</p>
            <button onClick={() => window.location.href = '/'} className="btn-primary mx-auto">
              Go to CollabFlow
            </button>
          </>
        )}
        {status === 'idle' && (
          <>
            <Loader size={32} className="text-slate-600 mx-auto" />
            <p className="text-sm text-slate-500">Loading…</p>
          </>
        )}
      </div>
    </div>
  );
}
