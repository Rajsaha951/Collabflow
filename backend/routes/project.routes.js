import { Router } from 'express';
import { authenticate } from '../middleware/auth.middleware.js';
import { authorize } from '../middleware/rbac.middleware.js';
import {
  getAllProjects, getProjectById, createProject,
  updateProject, deleteProject, addCollaborator, removeCollaborator,
  inviteCollaborator, joinByToken, findUserByEmail,
} from '../controllers/project.controller.js';
import { getActivityFeed } from '../controllers/activity.controller.js';

const router = Router();
router.use(authenticate);

// ── Static / special routes MUST come before /:id to avoid being swallowed ──
// GET /api/projects/users/search?email= must be before GET /:id
router.get('/users/search', findUserByEmail);
// POST /api/projects/join/:token — no project-level RBAC needed, just user auth
router.post('/join/:token', joinByToken);

// ── Project CRUD ─────────────────────────────────────────────────────────────
router.get('/',    getAllProjects);
router.post('/',   createProject);
router.get('/:id',    authorize('viewer'), getProjectById);
router.put('/:id',    authorize('editor'), updateProject);
router.delete('/:id', authorize('owner'),  deleteProject);

// ── Collaboration ─────────────────────────────────────────────────────────────
router.post('/:id/invite',      authorize('admin'),  inviteCollaborator);
router.post('/:id/collaborators',  authorize('admin'),   addCollaborator);
router.delete('/:id/collaborators/:collaboratorId', authorize('admin'), removeCollaborator);

// ── Activity ──────────────────────────────────────────────────────────────────
router.get('/:id/activity', authorize('viewer'), getActivityFeed);

export default router;
