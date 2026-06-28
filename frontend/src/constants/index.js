export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

export const ROLES = { OWNER: 'owner', ADMIN: 'admin', EDITOR: 'editor', VIEWER: 'viewer' };

export const ROLE_LABELS = { owner: 'Owner', admin: 'Admin', editor: 'Editor', viewer: 'Viewer' };

export const ACTION_LABELS = {
  'project.created':      'created this project',
  'project.updated':      'updated the project',
  'collaborator.added':   'added a collaborator',
  'collaborator.removed': 'removed a collaborator',
  'collaborator.joined':  'joined the workspace',
  'document.edited':      'edited the document',
  'diagram.updated':      'updated the whiteboard',
  'ai.summary':           'generated an AI summary',
  'ai.diagram':           'generated an AI diagram',
  'ai.improved':          'improved writing with AI',
};

export const SOCKET_EVENTS = {
  PROJECT_JOIN:          'project:join',
  PROJECT_LEAVE:         'project:leave',
  PRESENCE_INIT:         'presence:init',
  PRESENCE_JOINED:       'presence:joined',
  PRESENCE_LEFT:         'presence:left',
  PRESENCE_VIEW_CHANGE:  'presence:view-change',
  PRESENCE_VIEW_CHANGED: 'presence:view-changed',
  EDITOR_UPDATE:         'editor:update',
  EDITOR_UPDATED:        'editor:updated',
  EDITOR_CURSOR:         'editor:cursor',
  EDITOR_TYPING:         'editor:typing',
  EDITOR_SYNC_REQUIRED:  'editor:sync-required',
  WHITEBOARD_UPDATE:     'whiteboard:update',
  WHITEBOARD_UPDATED:    'whiteboard:updated',
  WHITEBOARD_NODE_MOVE:  'whiteboard:node-move',
  WHITEBOARD_NODE_MOVING:'whiteboard:node-moving',
};
