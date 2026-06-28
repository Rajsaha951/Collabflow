import { projectService } from '../services/project.service.js';
import { catchAsync } from '../utils/catchAsync.js';
import { createProjectSchema, updateProjectSchema } from '../middleware/validation.middleware.js';

const actor = (req) => ({
  userId: req.user.userId,
  name:   req.user.name || req.user.email,
  email:  req.user.email,
});

export const getAllProjects = catchAsync(async (req, res) => {
  const { page, limit, search } = req.query;
  const result = await projectService.getAllProjects(req.user.userId, {
    page: Number(page) || 1, limit: Math.min(Number(limit) || 20, 100), search,
  });
  res.json({ success: true, ...result });
});

export const getProjectById = catchAsync(async (req, res) => {
  // req.project already loaded and permission-checked by authorize() middleware
  res.json({ success: true, data: req.project.toObject ? req.project.toObject() : req.project });
});

export const createProject = catchAsync(async (req, res) => {
  const data = createProjectSchema.parse({ ...req.body, owner: req.user.userId });
  const project = await projectService.createProject(data, actor(req));
  res.status(201).json({ success: true, data: project });
});

export const updateProject = catchAsync(async (req, res) => {
  const data = updateProjectSchema.parse(req.body);
  // Pass req.project (already loaded by authorize middleware) — no second DB fetch
  const project = await projectService.updateProject(req.project, data, actor(req));
  res.json({ success: true, data: project });
});

export const deleteProject = catchAsync(async (req, res) => {
  await projectService.deleteProject(req.params.id, req.user.userId);
  res.json({ success: true, message: 'Project deleted' });
});

export const addCollaborator = catchAsync(async (req, res) => {
  const project = await projectService.addCollaborator(
    req.params.id, req.user.userId, req.body, actor(req)
  );
  res.json({ success: true, data: project });
});

export const removeCollaborator = catchAsync(async (req, res) => {
  const project = await projectService.removeCollaborator(
    req.params.id, req.user.userId, req.params.collaboratorId, actor(req)
  );
  res.json({ success: true, data: project });
});

// ── Invitation flow ──────────────────────────────────────────────────────────

export const inviteCollaborator = catchAsync(async (req, res) => {
  const { email, role = 'editor' } = req.body;
  if (!email) return res.status(400).json({ success: false, message: 'email is required' });

  const invite = await projectService.inviteByEmail(
    req.params.id, req.user.userId, email, role, actor(req)
  );
  res.status(201).json({
    success: true,
    data: {
      token: invite.token,
      email: invite.email,
      role:  invite.role,
      joinUrl: `${req.headers.origin || 'http://localhost:5173'}/join/${invite.token}`,
    },
  });
});

export const joinByToken = catchAsync(async (req, res) => {
  const { token } = req.params;
  const project = await projectService.joinByInviteToken(
    token,
    req.user.userId,
    req.user.name || req.user.email,
    req.user.email,
  );
  res.json({ success: true, data: project });
});

export const findUserByEmail = catchAsync(async (req, res) => {
  const { email } = req.query;
  if (!email) return res.status(400).json({ success: false, message: 'email is required' });
  const user = await projectService.findUserByEmail(email);
  if (!user) return res.status(404).json({ success: false, message: 'User not found' });
  res.json({ success: true, data: { _id: user._id, name: user.name, email: user.email, avatarColor: user.avatarColor } });
});
