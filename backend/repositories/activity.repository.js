import { BaseRepository } from './base.repository.js';
import { Activity } from '../models/Activity.js';

export class ActivityRepository extends BaseRepository {
  constructor() { super(Activity); }

  async logActivity({ projectId, actor, action, metadata = {} }) {
    return this.Model.create({
      project: projectId,
      actor,
      action,
      metadata,
    });
  }

  async getFeed(projectId, { page = 1, limit = 30 } = {}) {
    const [activities, total] = await Promise.all([
      this.Model
        .find({ project: projectId })
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit)
        .lean(),
      this.Model.countDocuments({ project: projectId }),
    ]);
    return { activities, total, page, limit };
  }
}

export const activityRepository = new ActivityRepository();
