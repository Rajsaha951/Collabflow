import { jest } from '@jest/globals';

const mockProjectRepo = {
  findAccessible: jest.fn(),
  findByIdForUser: jest.fn(),
  findByIdForOwner: jest.fn(),
  create: jest.fn(),
  updateById: jest.fn(),
  updateContent: jest.fn(),
};
const mockActivityRepo = { logActivity: jest.fn() };

jest.mock('../../repositories/project.repository.js', () => ({ projectRepository: mockProjectRepo }));
jest.mock('../../repositories/activity.repository.js', () => ({ activityRepository: mockActivityRepo }));
jest.mock('../../config/logger.js', () => ({ logger: { info: jest.fn(), error: jest.fn(), warn: jest.fn() } }));

const { ProjectService } = await import('../../services/project.service.js');

const actor = { userId: 'u1', name: 'Test', email: 'test@test.com' };

describe('ProjectService', () => {
  let service;
  beforeEach(() => { service = new ProjectService(); jest.clearAllMocks(); });

  describe('getAllProjects', () => {
    it('delegates to repository with pagination options', async () => {
      mockProjectRepo.findAccessible.mockResolvedValue({ projects: [], total: 0 });
      await service.getAllProjects('u1', { page: 2, limit: 10 });
      expect(mockProjectRepo.findAccessible).toHaveBeenCalledWith('u1', { page: 2, limit: 10 });
    });
  });

  describe('createProject', () => {
    it('creates project and logs activity', async () => {
      const project = { _id: 'p1', name: 'Test Project' };
      mockProjectRepo.create.mockResolvedValue(project);
      mockActivityRepo.logActivity.mockResolvedValue({});

      const result = await service.createProject({ name: 'Test Project', owner: 'u1' }, actor);

      expect(result).toEqual(project);
      expect(mockActivityRepo.logActivity).toHaveBeenCalledWith(
        expect.objectContaining({ action: 'project.created' })
      );
    });
  });

  describe('getProjectById', () => {
    it('throws NotFoundError when project missing', async () => {
      mockProjectRepo.findByIdForUser.mockResolvedValue(null);
      await expect(service.getProjectById('bad', 'u1')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });

    it('returns project when found', async () => {
      const project = { _id: 'p1', name: 'Found' };
      mockProjectRepo.findByIdForUser.mockResolvedValue(project);
      const result = await service.getProjectById('p1', 'u1');
      expect(result).toEqual(project);
    });
  });

  describe('deleteProject', () => {
    it('throws NotFoundError when user is not owner', async () => {
      mockProjectRepo.findByIdForOwner.mockResolvedValue(null);
      await expect(service.deleteProject('p1', 'not-owner')).rejects.toMatchObject({ code: 'NOT_FOUND' });
    });

    it('deletes project when user is owner', async () => {
      const project = { deleteOne: jest.fn() };
      mockProjectRepo.findByIdForOwner.mockResolvedValue(project);
      await service.deleteProject('p1', 'owner-id');
      expect(project.deleteOne).toHaveBeenCalled();
    });
  });
});
