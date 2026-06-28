import request from 'supertest';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';

process.env.JWT_SECRET = 'test-secret-at-least-32-characters-long!!';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-at-least-32-chars!';
process.env.MONGODB_URI = 'placeholder';
process.env.OPENAI_API_KEY = 'test-key';
process.env.NODE_ENV = 'test';

let mongod, app, token, projectId;

beforeAll(async () => {
  mongod = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongod.getUri();
  const mod = await import('../../server.js');
  app = mod.app;

  // Register + login to get token
  const reg = await request(app).post('/api/auth/register')
    .send({ name: 'Alice', email: 'alice@test.com', password: 'password123' });
  token = reg.body.data.accessToken;
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongod.stop();
});

const auth = () => ({ Authorization: `Bearer ${token}` });

describe('POST /api/projects', () => {
  it('creates a project for authenticated user', async () => {
    const res = await request(app).post('/api/projects')
      .set(auth()).send({ name: 'My Project' });

    expect(res.status).toBe(201);
    expect(res.body.data.name).toBe('My Project');
    projectId = res.body.data._id;
  });

  it('rejects unauthenticated request', async () => {
    const res = await request(app).post('/api/projects').send({ name: 'Hack' });
    expect(res.status).toBe(401);
  });

  it('rejects missing name', async () => {
    const res = await request(app).post('/api/projects').set(auth()).send({});
    expect(res.status).toBe(400);
  });
});

describe('GET /api/projects', () => {
  it('returns user projects', async () => {
    const res = await request(app).get('/api/projects').set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.projects)).toBe(true);
  });
});

describe('GET /api/projects/:id', () => {
  it('returns project by id', async () => {
    const res = await request(app).get(`/api/projects/${projectId}`).set(auth());
    expect(res.status).toBe(200);
    expect(res.body.data._id).toBe(projectId);
  });

  it('returns 404 for unknown id', async () => {
    const res = await request(app)
      .get('/api/projects/000000000000000000000000').set(auth());
    expect(res.status).toBe(404);
  });
});

describe('PUT /api/projects/:id', () => {
  it('updates project name', async () => {
    const res = await request(app).put(`/api/projects/${projectId}`)
      .set(auth()).send({ name: 'Renamed Project' });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe('Renamed Project');
  });
});

describe('GET /api/projects/:id/activity', () => {
  it('returns activity feed', async () => {
    const res = await request(app).get(`/api/projects/${projectId}/activity`).set(auth());
    expect(res.status).toBe(200);
    expect(Array.isArray(res.body.activities)).toBe(true);
  });
});

describe('DELETE /api/projects/:id', () => {
  it('deletes own project', async () => {
    const create = await request(app).post('/api/projects')
      .set(auth()).send({ name: 'To Delete' });
    const id = create.body.data._id;

    const del = await request(app).delete(`/api/projects/${id}`).set(auth());
    expect(del.status).toBe(200);
  });
});
