import mongoose from 'mongoose';

/**
 * Activity — append-only event log for a project.
 * Every meaningful user action creates an Activity document.
 * The feed is rendered in the frontend to show "Raj is editing Document A" style events.
 */

export const ACTION_TYPES = {
  // Project lifecycle
  PROJECT_CREATED:      'project.created',
  PROJECT_UPDATED:      'project.updated',
  PROJECT_DELETED:      'project.deleted',
  // Collaboration
  COLLABORATOR_ADDED:   'collaborator.added',
  COLLABORATOR_REMOVED: 'collaborator.removed',
  COLLABORATOR_JOINED:  'collaborator.joined',   // first time a shared user opens the project
  // Document
  DOCUMENT_EDITED:      'document.edited',
  DOCUMENT_VIEWED:      'document.viewed',
  // Whiteboard
  DIAGRAM_UPDATED:      'diagram.updated',
  // AI
  AI_SUMMARY_GENERATED: 'ai.summary',
  AI_DIAGRAM_GENERATED: 'ai.diagram',
  AI_IMPROVED:          'ai.improved',
};

const activitySchema = new mongoose.Schema(
  {
    project: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Project',
      required: true,
      index: true,
    },
    actor: {
      userId: { type: String, required: true },
      name:   { type: String, required: true },
      email:  { type: String, required: true },
    },
    action: {
      type: String,
      enum: Object.values(ACTION_TYPES),
      required: true,
    },
    metadata: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

// Compound index: fetch feed for a project sorted by time
activitySchema.index({ project: 1, createdAt: -1 });

// TTL: auto-delete activities older than 90 days to keep collection lean
activitySchema.index({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 60 * 60 });

export const Activity = mongoose.model('Activity', activitySchema);
