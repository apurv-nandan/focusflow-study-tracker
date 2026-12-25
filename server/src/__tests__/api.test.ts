import request from 'supertest';
import { createApp } from '../app.js';
import { createSqliteStorage, StorageAdapter } from '../services/storageService.js';

describe('FocusFlow Express + SQLite REST API & Auth Security', () => {
  let storage: StorageAdapter;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    process.env.ADMIN_LOGIN_ID = 'admin';
    process.env.ADMIN_PASSWORD = 'AdminStrong123!';
    storage = createSqliteStorage(':memory:');
    app = createApp(storage, {
      verifyGoogleIdToken: async (token: string) => {
        if (token === 'valid-google-token') {
          return {
            sub: 'google-sub-123',
            email: 'googleuser@example.com',
            name: 'Google User',
            emailVerified: true,
          };
        }
        throw new Error('Invalid token');
      },
    });
  });

  afterEach(() => {
    storage.close();
  });

  it('GET /health returns standardized envelope with sqlite status', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.error).toBeNull();
    expect(res.body.data.status).toBe('ok');
    expect(res.body.data.storage).toBe('sqlite');
  });

  it('rejects unauthenticated access to protected routes with 401', async () => {
    expect((await request(app).get('/sessions')).status).toBe(401);
    expect((await request(app).get('/subjects')).status).toBe(401);
    expect((await request(app).get('/auth/me')).status).toBe(401);
    expect((await request(app).get('/auth/admin/users')).status).toBe(401);
  });

  it('enforces strong passwords, prevents role escalation, and restricts admin routes (403)', async () => {
    const weakRes = await request(app).post('/auth/register').send({
      name: 'Alice',
      loginId: 'alice',
      password: '123',
    });
    expect(weakRes.status).toBe(400);

    const agent = request.agent(app);
    // Attempt privilege escalation via role='admin' in registration body
    const regRes = await agent.post('/auth/register').send({
      name: 'Alice',
      loginId: 'alice',
      email: 'alice@example.com',
      password: 'Password123',
      role: 'admin',
    });
    expect(regRes.status).toBe(201);
    expect(regRes.body.data.role).toBe('user');
    expect(regRes.body.data.passwordHash).toBeUndefined();
    expect(regRes.headers['set-cookie']?.[0]).toContain('HttpOnly');

    // Regular user cannot access admin users list
    const adminForbidden = await agent.get('/auth/admin/users');
    expect(adminForbidden.status).toBe(403);
  });

  it('allows admin login via loginId and grants RBAC access to /auth/admin/users', async () => {
    const adminAgent = request.agent(app);
    const loginRes = await adminAgent.post('/auth/login').send({
      identifier: 'admin',
      password: 'AdminStrong123!',
    });
    expect(loginRes.status).toBe(200);
    expect(loginRes.body.data.loginId).toBe('admin');
    expect(loginRes.body.data.role).toBe('admin');

    const usersRes = await adminAgent.get('/auth/admin/users');
    expect(usersRes.status).toBe(200);
    expect(usersRes.body.data.some((u: { loginId: string }) => u.loginId === 'admin')).toBe(true);
    expect(usersRes.body.data[0].passwordHash).toBeUndefined();
  });

  it('verifies Google ID tokens securely and rejects forged tokens', async () => {
    const badGoogle = await request(app).post('/auth/google').send({ credential: 'forged' });
    expect(badGoogle.status).toBe(401);

    const googleAgent = request.agent(app);
    const okGoogle = await googleAgent
      .post('/auth/google')
      .send({ credential: 'valid-google-token' });
    expect(okGoogle.status).toBe(200);
    expect(okGoogle.body.data.email).toBe('googleuser@example.com');
    expect(okGoogle.body.data.authProvider).toBe('google');
    expect(okGoogle.body.data.role).toBe('user');
    expect((await googleAgent.get('/subjects')).body.data).toEqual([]);
    expect((await googleAgent.get('/sessions')).body.data).toEqual([]);
    expect((await googleAgent.get('/tasks')).body.data).toEqual([]);
    expect((await googleAgent.get('/notes')).body.data).toEqual([]);
  });

  it('starts brand-new registered users with zero pre-fed subjects, sessions, tasks, or notes', async () => {
    const newAgent = request.agent(app);
    const reg = await newAgent.post('/auth/register').send({
      name: 'Fresh User',
      loginId: 'freshuser',
      password: 'Password123',
    });
    expect(reg.status).toBe(201);
    expect((await newAgent.get('/subjects')).body.data).toEqual([]);
    expect((await newAgent.get('/sessions')).body.data).toEqual([]);
    expect((await newAgent.get('/tasks')).body.data).toEqual([]);
    expect((await newAgent.get('/notes')).body.data).toEqual([]);
  });

  it('isolates study data between users (IDOR protection) and supports full CRUD', async () => {
    const userA = request.agent(app);
    await userA.post('/auth/register').send({
      name: 'User A',
      loginId: 'usera',
      password: 'Password123',
    });

    const userB = request.agent(app);
    await userB.post('/auth/register').send({
      name: 'User B',
      loginId: 'userb',
      password: 'Password123',
    });

    const createRes = await userA.post('/sessions').send({
      durationMinutes: 25,
      subjectName: 'DSA',
      topicName: 'Graphs',
      notes: 'Private note',
    });
    expect(createRes.status).toBe(201);
    const id = createRes.body.data.id as string;

    // User B must not see, update, or delete User A's session
    expect((await userB.get('/sessions')).body.data).toHaveLength(0);
    expect((await userB.put(`/sessions/${id}`).send({ notes: 'Hacked' })).status).toBe(404);
    expect((await userB.delete(`/sessions/${id}`)).status).toBe(404);

    // User A can update and delete their own session
    const updateRes = await userA.put(`/sessions/${id}`).send({ notes: 'Updated note' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.notes).toBe('Updated note');
    expect((await userA.delete(`/sessions/${id}`)).status).toBe(200);
  });

  it('supports CRUD for /subjects, /tasks, /notes, /goals, /settings, and /analytics', async () => {
    const agent = request.agent(app);
    await agent.post('/auth/register').send({
      name: 'Tester',
      loginId: 'tester1',
      password: 'Password123',
    });

    expect((await agent.post('/subjects').send({ name: 'System Design' })).status).toBe(201);
    const taskRes = await agent.post('/tasks').send({ title: 'Consistent hashing' });
    expect(taskRes.status).toBe(201);
    expect(
      (await agent.put(`/tasks/${taskRes.body.data.id}`).send({ status: 'completed' })).status
    ).toBe(200);
    expect((await agent.post('/notes').send({ title: 'CAP', content: '# CAP' })).status).toBe(201);
    expect((await agent.post('/goals').send({ dailyMinutes: 150 })).status).toBe(200);
    expect((await agent.post('/settings').send({ theme: 'dark' })).status).toBe(200);
    expect((await agent.get('/analytics')).status).toBe(200);
  });

  it('rate-limits repeated login attempts with 429', async () => {
    for (let i = 0; i < 20; i += 1) {
      await request(app).post('/auth/login').send({ identifier: 'admin', password: 'wrong' });
    }
    const blocked = await request(app)
      .post('/auth/login')
      .send({ identifier: 'admin', password: 'wrong' });
    expect(blocked.status).toBe(429);
  });

  it('enforces production CORS allowed origins including Vercel subdomains and rejects others with 403', async () => {
    const prevOrigin = process.env.CLIENT_ORIGIN;
    process.env.CLIENT_ORIGIN = 'https://focusflow.vercel.app/,https://*.vercel.app';
    try {
      const prodApp = createApp(storage);
      const okExact = await request(prodApp)
        .get('/health')
        .set('Origin', 'https://focusflow.vercel.app');
      expect(okExact.status).toBe(200);
      expect(okExact.headers['access-control-allow-origin']).toBe('https://focusflow.vercel.app');

      const okWildcard = await request(prodApp)
        .get('/health')
        .set('Origin', 'https://preview-123.vercel.app');
      expect(okWildcard.status).toBe(200);

      const rejected = await request(prodApp)
        .get('/health')
        .set('Origin', 'https://evil.example.com');
      expect(rejected.status).toBe(403);
    } finally {
      if (prevOrigin === undefined) {
        delete process.env.CLIENT_ORIGIN;
      } else {
        process.env.CLIENT_ORIGIN = prevOrigin;
      }
    }
  });
});
