import { projectService } from '../services/project.service.js';
import { catchAsync } from '../utils/catchAsync.js';

export const getActivityFeed = catchAsync(async (req, res) => {
  const { page, limit } = req.query;
  const result = await projectService.getActivityFeed(
    req.params.id,
    req.user.userId,
    { page: Number(page) || 1, limit: Number(limit) || 30 }
  );
  res.json({ success: true, ...result });
});
