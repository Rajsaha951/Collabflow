import { BaseRepository } from './base.repository.js';
import { Project } from '../models/Project.js';

export class ProjectRepository extends BaseRepository {
  constructor() { super(Project); }

  /**
   * Find all projects a user can see (owns OR is a collaborator on).
   * Supports full-text search, pagination.
   */
  async findAccessible(userId, { search = '', page = 1, limit = 20 } = {}) {
    const baseQuery = {
      isArchived: false,
      $or: [{ owner: userId }, { 'collaborators.userId': userId }],
    };

    if (search) {
      baseQuery.$text = { $search: search };
    }

    const [projects, total] = await Promise.all([
      this.Model
        .find(baseQuery)
        .sort({ updatedAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .select('-content -diagram')   // exclude heavy fields from list view
        .lean(),
      this.Model.countDocuments(baseQuery),
    ]);

    return { projects, total, page, limit, totalPages: Math.ceil(total / limit) };
  }

  /** Find a project by id — validates the user has access */
  async findByIdForUser(projectId, userId) {
    return this.Model.findOne({
      _id: projectId,
      isArchived: false,
      $or: [{ owner: userId }, { 'collaborators.userId': userId }],
    });
  }

  /** Find a project by id for the owner only (e.g. delete) */
  async findByIdForOwner(projectId, ownerId) {
    return this.Model.findOne({ _id: projectId, owner: ownerId });
  }

  async updateContent(projectId, content, userId) {
    return this.Model.findByIdAndUpdate(
      projectId,
      { $set: { content, lastEditedBy: userId, lastEditedAt: new Date() } },
      { new: true }
    ).lean();
  }
}

export const projectRepository = new ProjectRepository();
