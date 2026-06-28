import { projectRepository } from '../repositories/project.repository.js';
import { activityRepository } from '../repositories/activity.repository.js';
import { NotFoundError, ForbiddenError } from '../utils/AppError.js';
import { ACTION_TYPES } from '../models/Activity.js';
import { ROLES } from '../models/Project.js';

export class ProjectService {
  async getAllProjects(userId, opts) {
    return projectRepository.findAccessible(userId, opts);
  }

  async getProjectById(projectId, userId) {
    const project = await projectRepository.findByIdForUser(projectId, userId);
    if (!project) throw new NotFoundError('Project');
    return project;
  }

  async createProject(data, actor) {
    const project = await projectRepository.create(data);
    await activityRepository.logActivity({
      projectId: project._id,
      actor,
      action: ACTION_TYPES.PROJECT_CREATED,
      metadata: { name: project.name },
    });
    return project;
  }

  /**
   * updateProject — accepts an already-loaded project doc from RBAC middleware
   * to avoid double DB round-trips and redundant permission checks.
   */
  async updateProject(project, updates, actor) {
    const { owner: _o, collaborators: _c, isArchived: _a, ...safe } = updates;

    const updated = await projectRepository.updateById(project._id, {
      ...safe,
      lastEditedBy: actor.userId,
      lastEditedAt: new Date(),
    });

    await activityRepository.logActivity({
      projectId: project._id,
      actor,
      action: ACTION_TYPES.PROJECT_UPDATED,
      metadata: { fields: Object.keys(safe) },
    }).catch(() => {}); // non-critical — don't fail save if activity log fails

    return updated;
  }

  async deleteProject(projectId, userId) {
    const project = await projectRepository.findByIdForOwner(projectId, userId);
    if (!project) throw new NotFoundError('Project');
    await project.deleteOne();
  }

  async addCollaborator(projectId, ownerId, { collaboratorId, collaboratorEmail, collaboratorName, role = ROLES.VIEWER }, actor) {
    const project = await projectRepository.findByIdForOwner(projectId, ownerId);
    if (!project) throw new NotFoundError('Project');
    if (collaboratorId === ownerId) throw new ForbiddenError('Owner cannot be added as collaborator');

    const existing = project.collaborators.find(c => c.userId === collaboratorId);
    if (existing) {
      existing.role = role;
    } else {
      project.collaborators.push({ userId: collaboratorId, email: collaboratorEmail, name: collaboratorName, role });
    }
    await project.save();

    await activityRepository.logActivity({
      projectId, actor, action: ACTION_TYPES.COLLABORATOR_ADDED,
      metadata: { collaboratorId, role },
    }).catch(() => {});

    return project.toObject();
  }

  async removeCollaborator(projectId, ownerId, collaboratorId, actor) {
    const project = await projectRepository.findByIdForOwner(projectId, ownerId);
    if (!project) throw new NotFoundError('Project');
    project.collaborators = project.collaborators.filter(c => c.userId !== collaboratorId);
    await project.save();

    await activityRepository.logActivity({
      projectId, actor, action: ACTION_TYPES.COLLABORATOR_REMOVED,
      metadata: { collaboratorId },
    }).catch(() => {});

    return project.toObject();
  }

  async getActivityFeed(projectId, userId, opts) {
    const project = await projectRepository.findByIdForUser(projectId, userId);
    if (!project) throw new NotFoundError('Project');
    return activityRepository.getFeed(projectId, opts);
  }

  // ── Invitation/join flow ──────────────────────────────────────────────────

  async inviteByEmail(projectId, ownerId, email, role, actor) {
    const project = await projectRepository.findByIdForOwner(projectId, ownerId);
    if (!project) throw new NotFoundError('Project');

    // Return the project invite token — in production you'd email this link
    const { Invitation } = await import('../models/Invitation.js');
    const existing = await Invitation.findOne({ project: projectId, email });
    if (existing && existing.status === 'pending') return existing;

    const invite = await Invitation.create({ project: projectId, invitedBy: ownerId, email, role });

    await activityRepository.logActivity({
      projectId, actor, action: ACTION_TYPES.COLLABORATOR_ADDED,
      metadata: { invitedEmail: email, role },
    }).catch(() => {});

    return invite;
  }

  async joinByInviteToken(token, userId, userName, userEmail) {
    const { Invitation } = await import('../models/Invitation.js');
    const invite = await Invitation.findOne({ token, status: 'pending' });

    if (!invite) throw new NotFoundError('Invitation');
    if (new Date() > invite.expiresAt) {
      invite.status = 'expired';
      await invite.save();
      throw new ForbiddenError('Invitation has expired');
    }

    const project = await projectRepository.findByIdForOwner(invite.project, invite.invitedBy);
    if (!project) throw new NotFoundError('Project');

    // Add user as collaborator
    const already = project.collaborators.find(c => c.userId === userId);
    if (!already) {
      project.collaborators.push({ userId, email: userEmail, name: userName, role: invite.role });
      await project.save();
    }

    invite.status = 'accepted';
    await invite.save();

    return project.toObject();
  }

  /**
   * searchUsers — find users by email so the owner can invite them directly
   * without needing to know their userId.
   */
  async findUserByEmail(email) {
    const { User } = await import('../models/User.js');
    const user = await User.findOne({ email }).select('_id name email avatarColor');
    return user;
  }
}

export const projectService = new ProjectService();
