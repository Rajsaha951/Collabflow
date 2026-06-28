import React, { useState, useEffect, useRef, useCallback } from 'react';
import ReactFlow, { addEdge, Background, Controls, MiniMap, useNodesState, useEdgesState } from 'reactflow';
import 'reactflow/dist/style.css';
import { Plus, Trash2, Wand2, Loader } from 'lucide-react';
import { useSharedSocket } from '../context/SocketContext.jsx';
import { projectsApi, aiApi } from '../services/api.js';
import { SOCKET_EVENTS } from '../constants/index.js';

const DEBOUNCE = 800;

export default function Whiteboard({ projectId, initialDiagram }) {
  const [nodes, setNodes, onNodesChange] = useNodesState(initialDiagram?.nodes || []);
  const [edges, setEdges, onEdgesChange] = useEdgesState(initialDiagram?.edges || []);
  const [aiPrompt, setAiPrompt]   = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [showAi, setShowAi]       = useState(false);
  const saveTimer = useRef(null);
  const nodesRef  = useRef(nodes);
  const edgesRef  = useRef(edges);

  useEffect(() => { nodesRef.current = nodes; }, [nodes]);
  useEffect(() => { edgesRef.current = edges; }, [edges]);

  // Use the shared socket — no new connection
  const { emit, on } = useSharedSocket();

  useEffect(() => {
    const off = on(SOCKET_EVENTS.WHITEBOARD_UPDATED, ({ diagram }) => {
      setNodes(diagram.nodes || []);
      setEdges(diagram.edges || []);
    });
    return () => off?.();
  }, [on]);

  useEffect(() => {
    emit(SOCKET_EVENTS.PRESENCE_VIEW_CHANGE, { projectId, view: 'whiteboard' });
  }, [emit, projectId]);

  // Reset when switching projects
  useEffect(() => {
    setNodes(initialDiagram?.nodes || []);
    setEdges(initialDiagram?.edges || []);
  }, [projectId, initialDiagram]);

  const persist = useCallback((n, e) => {
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(() => {
      const diagram = { nodes: n, edges: e };
      emit(SOCKET_EVENTS.WHITEBOARD_UPDATE, { projectId, diagram, operation: 'full-replace' });
      projectsApi.update(projectId, { diagram });
    }, DEBOUNCE);
  }, [emit, projectId]);

  const onConnect = useCallback((params) => {
    setEdges(eds => {
      const next = addEdge({ ...params, animated: true }, eds);
      persist(nodesRef.current, next);
      return next;
    });
  }, [persist]);

  const addNode = () => {
    const label = prompt('Node label:') || `Node ${nodesRef.current.length + 1}`;
    const newNode = {
      id: `node_${Date.now()}`,
      type: 'default',
      data: { label },
      position: { x: 80 + Math.random() * 480, y: 80 + Math.random() * 320 },
    };
    const next = [...nodesRef.current, newNode];
    setNodes(next);
    persist(next, edgesRef.current);
  };

  const clearBoard = () => {
    if (!confirm('Clear all nodes and edges?')) return;
    setNodes([]); setEdges([]);
    persist([], []);
  };

  const generateFromAI = async () => {
    if (!aiPrompt.trim()) return;
    setAiLoading(true);
    try {
      const res = await aiApi.toDiagram(aiPrompt);
      const diagram = res.data?.diagram || { nodes: [], edges: [] };
      setNodes(diagram.nodes);
      setEdges(diagram.edges);
      persist(diagram.nodes, diagram.edges);
      setAiPrompt('');
      setShowAi(false);
    } catch (e) {
      alert('AI generation failed: ' + e.message);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="flex flex-col h-full bg-surface">
      <div className="flex flex-wrap items-center gap-2 px-4 py-2 bg-surface-1 border-b border-border">
        <button onClick={addNode} className="btn-primary py-1.5 text-xs">
          <Plus size={13} /> Add Node
        </button>
        <button onClick={() => setShowAi(!showAi)}
          className={`btn py-1.5 text-xs ${showAi ? 'bg-purple-600 text-white' : 'btn-ghost text-slate-400'}`}>
          <Wand2 size={13} /> AI Generate
        </button>
        {showAi && (
          <>
            <input className="input flex-1 min-w-[220px] py-1.5 text-xs"
              placeholder="e.g. 'User auth flow with JWT and refresh tokens'"
              value={aiPrompt} onChange={e => setAiPrompt(e.target.value)}
              onKeyDown={e => e.key === 'Enter' && generateFromAI()} autoFocus />
            <button onClick={generateFromAI} disabled={aiLoading || !aiPrompt.trim()}
              className="btn bg-purple-600 hover:bg-purple-500 text-white py-1.5 text-xs">
              {aiLoading ? <Loader size={13} className="animate-spin" /> : 'Generate'}
            </button>
          </>
        )}
        <div className="ml-auto flex items-center gap-3">
          <span className="text-xs text-slate-600 hidden sm:inline">{nodes.length} nodes · {edges.length} edges</span>
          <button onClick={clearBoard} className="btn-danger py-1.5 text-xs">
            <Trash2 size={13} /> Clear
          </button>
        </div>
      </div>
      <div className="flex-1">
        <ReactFlow
          nodes={nodes} edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeDragStop={(_, node) => {
            const next = nodesRef.current.map(n => n.id === node.id ? node : n);
            persist(next, edgesRef.current);
          }}
          fitView
        >
          <Background color="#2a3347" gap={20} size={1} />
          <Controls className="!border-border !bg-surface-2 !shadow-none" />
          <MiniMap className="!bg-surface-2 !border-border" nodeColor="#3b82f6" maskColor="rgba(15,17,23,0.7)" />
        </ReactFlow>
      </div>
    </div>
  );
}
