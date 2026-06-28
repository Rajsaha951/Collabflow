import React from 'react';

export default function PresenceAvatars({ users = [] }) {
  if (!users.length) return null;
  const visible  = users.slice(0, 5);
  const overflow = users.length - visible.length;
  return (
    <div className="flex items-center gap-2">
      <div className="flex -space-x-2">
        {visible.map(u => (
          <div key={u.socketId} title={u.email}
            className="w-7 h-7 rounded-full border-2 border-surface-1 flex items-center justify-center
              text-[10px] font-bold text-white transition-transform hover:scale-110 hover:z-10 cursor-default"
            style={{ backgroundColor: u.color }}>
            {u.email?.slice(0,2).toUpperCase()}
          </div>
        ))}
        {overflow > 0 && (
          <div className="w-7 h-7 rounded-full border-2 border-surface-1 bg-surface-3 flex items-center justify-center text-[10px] font-medium text-slate-400">
            +{overflow}
          </div>
        )}
      </div>
      <span className="text-xs text-slate-500">{users.length} online</span>
    </div>
  );
}
