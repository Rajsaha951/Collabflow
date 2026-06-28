import React, { useState, useRef, useEffect } from 'react';
import { Send, Loader, Bot, User, Sparkles, FileText, Wand2, Share2, Trash2, Copy, Check } from 'lucide-react';
import { aiApi } from '../services/api.js';

const MODES = [
  { id: 'chat',      label: 'Chat',      icon: Sparkles, hint: 'Ask anything about your document' },
  { id: 'summarize', label: 'Summarize', icon: FileText,  hint: 'Generate a structured summary' },
  { id: 'improve',   label: 'Improve',   icon: Wand2,     hint: 'Rewrite for clarity and polish' },
  { id: 'diagram',   label: 'Diagram',   icon: Share2,    hint: 'Describe a diagram to generate' },
];

const TONES = ['professional', 'casual', 'academic', 'concise'];

const QUICK = {
  chat:      ['What is this about?', 'Suggest improvements', 'List the key topics'],
  summarize: ['Summarize the document', 'Give me a TL;DR', 'List the main points'],
  improve:   ['Make it more concise', 'Fix grammar', 'Make it more engaging'],
  diagram:   ['JWT auth flow', 'REST API architecture', 'Agile sprint cycle'],
};

function Bubble({ msg }) {
  const [copied, setCopied] = useState(false);
  const isUser = msg.role === 'user';

  const copy = () => {
    navigator.clipboard.writeText(msg.content);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  return (
    <div className={`flex gap-3 ${isUser ? 'flex-row-reverse' : ''}`}>
      <div className={`w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center text-xs
        ${isUser ? 'bg-blue-600' : 'bg-purple-600/40 border border-purple-500/30'}`}>
        {isUser ? <User size={13} /> : <Bot size={13} className="text-purple-300" />}
      </div>
      <div className={`group relative max-w-[80%] rounded-xl px-4 py-3 text-sm leading-relaxed
        ${isUser ? 'bg-blue-600 text-white rounded-tr-sm' : 'bg-surface-2 border border-border text-slate-300 rounded-tl-sm'}`}>
        <pre className="whitespace-pre-wrap font-sans">{msg.content}</pre>
        {!isUser && (
          <button onClick={copy}
            className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 p-1 rounded hover:bg-white/10 text-slate-500 hover:text-slate-300 transition-all">
            {copied ? <Check size={12} className="text-emerald-400" /> : <Copy size={12} />}
          </button>
        )}
      </div>
    </div>
  );
}

export default function AIChat({ projectId, projectContent }) {
  const [mode, setMode]     = useState('chat');
  const [messages, setMessages] = useState([]);
  const [input, setInput]   = useState('');
  const [tone, setTone]     = useState('professional');
  const [loading, setLoading] = useState(false);
  const bottomRef = useRef(null);

  useEffect(() => { bottomRef.current?.scrollIntoView({ behavior: 'smooth' }); }, [messages, loading]);

  const addMsg = (role, content) => setMessages(p => [...p, { role, content }]);

  const send = async () => {
    const text = input.trim();
    if (!text || loading) return;
    setInput('');
    setLoading(true);
    addMsg('user', text);

    try {
      let result = '';
      if (mode === 'chat') {
        const history = messages.map(m => ({ role: m.role === 'ai' ? 'assistant' : m.role, content: m.content }));
        const res = await aiApi.complete(text, projectContent?.slice(0, 1000), history);
        result = res.data?.result || '';
      } else if (mode === 'summarize') {
        const res = await aiApi.summarize(text || projectContent || 'No content provided.');
        result = res.data?.summary || '';
      } else if (mode === 'improve') {
        const res = await aiApi.improve(text, tone);
        result = res.data?.improved || '';
      } else if (mode === 'diagram') {
        const res = await aiApi.toDiagram(text);
        const d = res.data?.diagram || {};
        result = `Generated diagram with ${d.nodes?.length || 0} nodes and ${d.edges?.length || 0} edges.\n\nOpen the Whiteboard tab and use "AI Generate" to render it visually.`;
      }
      addMsg('ai', result);
    } catch (e) {
      addMsg('ai', `⚠️ ${e.message}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface">
      {/* Mode bar */}
      <div className="flex items-center gap-1 px-4 py-2 bg-surface-1 border-b border-border overflow-x-auto">
        {MODES.map(({ id, label, icon: Icon }) => (
          <button key={id} onClick={() => setMode(id)}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all
              ${mode === id ? 'bg-purple-600 text-white' : 'text-slate-500 hover:text-slate-200 hover:bg-white/5'}`}>
            <Icon size={12} /> {label}
          </button>
        ))}
        {mode === 'improve' && (
          <select value={tone} onChange={e => setTone(e.target.value)}
            className="ml-2 bg-surface-2 border border-border rounded-md px-2 py-1 text-xs text-slate-300 focus:outline-none focus:border-purple-500">
            {TONES.map(t => <option key={t} value={t}>{t}</option>)}
          </select>
        )}
        <button onClick={() => setMessages([])}
          className="ml-auto p-1.5 rounded hover:bg-white/5 text-slate-600 hover:text-slate-400 transition-colors" title="Clear">
          <Trash2 size={13} />
        </button>
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-6 py-4 space-y-4">
        {messages.length === 0 && (
          <div className="flex flex-col items-center justify-center h-full text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-purple-600/20 border border-purple-500/20 flex items-center justify-center">
              <Sparkles size={20} className="text-purple-400" />
            </div>
            <div>
              <p className="text-slate-400 font-medium mb-1">{MODES.find(m => m.id === mode)?.hint}</p>
              <p className="text-slate-600 text-sm">Try a suggestion or type your own</p>
            </div>
            <div className="flex flex-wrap gap-2 justify-center max-w-sm">
              {QUICK[mode].map(p => (
                <button key={p} onClick={() => setInput(p)}
                  className="px-3 py-1.5 text-xs rounded-full border border-border text-slate-500 hover:text-slate-200 hover:border-purple-500/50 transition-all">
                  {p}
                </button>
              ))}
            </div>
          </div>
        )}
        {messages.map((msg, i) => <Bubble key={i} msg={msg} />)}
        {loading && (
          <div className="flex gap-3">
            <div className="w-7 h-7 rounded-full flex-shrink-0 flex items-center justify-center bg-purple-600/40 border border-purple-500/30">
              <Bot size={13} className="text-purple-300" />
            </div>
            <div className="bg-surface-2 border border-border rounded-xl rounded-tl-sm px-4 py-3">
              <div className="flex gap-1 items-center">
                {[0,150,300].map(d => (
                  <span key={d} className="w-1.5 h-1.5 bg-purple-400 rounded-full animate-bounce"
                    style={{ animationDelay: `${d}ms` }} />
                ))}
              </div>
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="px-6 py-4 border-t border-border bg-surface-1">
        <div className="flex gap-3 items-end">
          <textarea value={input} onChange={e => setInput(e.target.value)}
            onKeyDown={e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); send(); } }}
            placeholder={
              mode === 'chat'      ? 'Ask anything… (Enter to send)' :
              mode === 'summarize' ? 'Paste text, or leave empty to summarize the document' :
              mode === 'improve'   ? 'Paste text to improve…' :
                                     'Describe the diagram you want…'
            }
            rows={2}
            className="input flex-1 resize-none py-2.5 text-sm leading-relaxed"
          />
          <button onClick={send} disabled={loading || !input.trim()}
            className="btn bg-purple-600 hover:bg-purple-500 text-white px-4 py-2.5 shrink-0">
            {loading ? <Loader size={16} className="animate-spin" /> : <Send size={16} />}
          </button>
        </div>
      </div>
    </div>
  );
}
