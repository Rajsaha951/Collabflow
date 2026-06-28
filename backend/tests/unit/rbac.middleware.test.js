import { jest } from '@jest/globals';

const mockFindByIdForUser = jest.fn();

jest.mock('../../repositories/project.repository.js', () => ({
  projectRepository: { findByIdForUser: mockFindByIdForUser },
}));
jest.mock('../../models/Project.js', () => ({
  ROLES: { OWNER: 'owner', ADMIN: 'admin', EDITOR: 'editor', VIEWER: 'viewer' },
  roleAtLeast: (userRole, required) => {
    const H = ['viewer','editor','admin','owner'];
    return H.indexOf(userRole) >= H.indexOf(required);
  },
}));

const { authorize } = await import('../../middleware/rbac.middleware.js');

function makeReq(userId, paramId = 'proj1') {
  return { user: { userId }, params: { id: paramId }, project: null, userRole: null };
}

function makeNext() { return jest.fn(); }

describe('authorize middleware', () => {
  beforeEach(() => jest.clearAllMocks());

  it('calls next() with ForbiddenError when role is insufficient', async () => {
    mockFindByIdForUser.mockResolvedValue({
      getUserRole: () => 'viewer',
    });
    const req = makeReq('viewer-user');
    const next = makeNext();
    await authorize('editor')(req, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 403 }));
  });

  it('calls next() with no error when role is sufficient', async () => {
    mockFindByIdForUser.mockResolvedValue({
      getUserRole: () => 'editor',
    });
    const req = makeReq('editor-user');
    const next = makeNext();
    await authorize('editor')(req, {}, next);
    expect(next).toHaveBeenCalledWith(); // no args = success
  });

  it('calls next() with NotFoundError when project missing', async () => {
    mockFindByIdForUser.mockResolvedValue(null);
    const req = makeReq('any-user');
    const next = makeNext();
    await authorize('viewer')(req, {}, next);
    expect(next).toHaveBeenCalledWith(expect.objectContaining({ statusCode: 404 }));
  });

  it('grants owner access to owner-level route', async () => {
    mockFindByIdForUser.mockResolvedValue({
      getUserRole: () => 'owner',
    });
    const req = makeReq('owner-id');
    const next = makeNext();
    await authorize('owner')(req, {}, next);
    expect(next).toHaveBeenCalledWith();
  });
});
