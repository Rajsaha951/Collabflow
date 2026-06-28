import { projectRepository } from '../repositories/project.repository.js';
import { roleAtLeast, ROLES } from '../models/Project.js';
import { ForbiddenError, NotFoundError } from '../utils/AppError.js';

/**
 * authorize(minimumRole)
 *
 * Route middleware that:
 *  1. Loads the project from :id or :projectId in the URL
 *  2. Resolves the requesting user's role
 *  3. Compares it against the required minimum
 *
 * Usage:
 *   router.delete('/:id', authenticate, authorize('owner'), deleteProject)
 *   router.put('/:id',    authenticate, authorize('editor'), updateProject)
 *   router.get('/:id',    authenticate, authorize('viewer'), getProject)
 *
 * Attaches req.project so the controller doesn't need to re-fetch.
 */
export const authorize = (minimumRole = ROLES.VIEWER) => async (req, res, next) => {
  try {
    const projectId = req.params.id || req.params.projectId;
    if (!projectId) return next(); // route doesn't have a project param — skip

    const project = await projectRepository.findByIdForUser(projectId, req.user.userId);

    if (!project) throw new NotFoundError('Project');

    const userRole = project.getUserRole(req.user.userId);

    if (!userRole || !roleAtLeast(userRole, minimumRole)) {
      throw new ForbiddenError(`This action requires at least the '${minimumRole}' role`);
    }

    req.project  = project;  // available downstream — no double DB round-trip
    req.userRole = userRole;
    next();
  } catch (err) {
    next(err);
  }
};
