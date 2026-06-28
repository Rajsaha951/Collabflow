import React, { useState, useEffect } from 'react';
import { Activity, Loader, RefreshCw } from 'lucide-react';
import { projectsApi } from '../services/api.js';
import { ACTION_LABELS } from '../constants/index.js';
import { formatRelativeTime, initials } from '../utils/index.js';

export default function ActivityFeed({ projectId }) {
  const [activities, setActivities] = useState([]);
  const [loading, setLoading]       = useState(true);
  const [error, setError]           = useState('');

  const fetchFeed = async () => {
    setLoading(true);
    setError('');
    try {
      const res = await projectsApi.getActivity(projectId);
      setActivities(res.activities || []);
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchFeed(); }, [projectId]);

  return (
    <div className="flex flex-col h-full bg-surface">
      <div className="flex items-center justify-between px-4 py-2.5 bg-surface-1 border-b border-border">
        <div className="flex items-center gap-2 text-sm font-medium text-slate-300">
          <Activity size={14} className="text-blue-400" />
          Activity Feed
        </div>
        <button onClick={fetchFeed} className="p-1.5 rounded hover:bg-white/5 text-slate-500 hover:text-slate-300 transition-colors">
          <RefreshCw size={13} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-4 py-3">
        {loading ? (
          <div className="flex justify-center py-10">
            <Loader size={18} className="animate-spin text-slate-600" />
          </div>
        ) : error ? (
          <p className="text-sm text-red-400 text-center py-6">{error}</p>
        ) : activities.length === 0 ? (
          <div className="text-center py-10">
            <Activity size={24} className="text-slate-700 mx-auto mb-2" />
            <p className="text-sm text-slate-600">No activity yet</p>
          </div>
        ) : (
          <div className="space-y-1">
            {activities.map((a) => (
              <div key={a._id} className="flex items-start gap-3 py-2.5 border-b border-border/50 last:border-0">
                <div
                  className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-[10px] font-bold text-white mt-0.5"
                  style={{ backgroundColor: stringToColor(a.actor.userId) }}
                >
                  {initials(a.actor.name, a.actor.email)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-slate-300">
                    <span className="font-medium text-slate-200">{a.actor.name}</span>
                    {' '}
                    <span className="text-slate-500">{ACTION_LABELS[a.action] || a.action}</span>
                  </p>
                  <p className="text-[11px] text-slate-600 mt-0.5">
                    {formatRelativeTime(a.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

// Deterministic colour from userId string
function stringToColor(str = '') {
  const COLORS = ['#3B82F6','#8B5CF6','#10B981','#F59E0B','#EF4444','#06B6D4','#EC4899'];
  let hash = 0;
  for (const c of str) hash = c.charCodeAt(0) + ((hash << 5) - hash);
  return COLORS[Math.abs(hash) % COLORS.length];
}
