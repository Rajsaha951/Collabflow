import mongoose from 'mongoose';

export const ROLES = { OWNER: 'owner', ADMIN: 'admin', EDITOR: 'editor', VIEWER: 'viewer' };

// Ordered list for permission comparison — higher index = higher privilege
const ROLE_HIERARCHY = [ROLES.VIEWER, ROLES.EDITOR, ROLES.ADMIN, ROLES.OWNER];

export function roleAtLeast(userRole, requiredRole) {
  return ROLE_HIERARCHY.indexOf(userRole) >= ROLE_HIERARCHY.indexOf(requiredRole);
}

const collaboratorSchema = new mongoose.Schema(
  {
    userId: { type: String, required: true },
    name:   { type: String },
    email:  { type: String },
    role:   { type: String, enum: Object.values(ROLES), default: ROLES.VIEWER },
    joinedAt: { type: Date, default: Date.now },
  },
  { _id: false }
);

const projectSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Project name is required'],
      trim: true,
      minlength: [1, 'Project name cannot be empty'],
      maxlength: [100, 'Project name cannot exceed 100 characters'],
    },
    description: { type: String, maxlength: 500, default: '' },
    content:     { type: String, default: '' },
    diagram: {
      nodes: { type: [mongoose.Schema.Types.Mixed], default: [] },
      edges: { type: [mongoose.Schema.Types.Mixed], default: [] },
    },
    owner: { type: String, required: true, index: true },
    collaborators: { type: [collaboratorSchema], default: [] },
    isArchived: { type: Boolean, default: false },
    lastEditedBy: { type: String },
    lastEditedAt: { type: Date },
  },
  { timestamps: true, versionKey: false }
);

projectSchema.index({ owner: 1, updatedAt: -1 });
projectSchema.index({ 'collaborators.userId': 1 });
projectSchema.index({ name: 'text', description: 'text' });

/**
 * Get a user's effective role in this project.
 * Returns null if the user has no access.
 */
projectSchema.methods.getUserRole = function (userId) {
  if (this.owner === userId) return ROLES.OWNER;
  const collab = this.collaborators.find(c => c.userId === userId);
  return collab?.role || null;
};

projectSchema.methods.hasAccess = function (userId) {
  return !!this.getUserRole(userId);
};

projectSchema.methods.canEdit = function (userId) {
  const role = this.getUserRole(userId);
  return role ? roleAtLeast(role, ROLES.EDITOR) : false;
};

export const Project = mongoose.model('Project', projectSchema);
