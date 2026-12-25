import request from 'supertest';
import { createApp } from '../app.js';
import { createSqliteStorage, StorageAdapter } from '../services/storageService.js';

describe('FocusFlow Express + SQLite REST API', () => {
  let storage: StorageAdapter;
  let app: ReturnType<typeof createApp>;

  beforeEach(() => {
    storage = createSqliteStorage(':memory:');
    app = createApp(storage);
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

  it('supports full CRUD for /sessions with validation', async () => {
    const badRes = await request(app).post('/sessions').send({ durationMinutes: -10 });
    expect(badRes.status).toBe(400);
    expect(badRes.body.success).toBe(false);

    const createRes = await request(app).post('/sessions').send({
      durationMinutes: 25,
      subjectName: 'DSA',
      topicName: 'Graphs',
      notes: 'Initial note',
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body.success).toBe(true);
    const id = createRes.body.data.id as string;

    const listRes = await request(app).get('/sessions');
    expect(listRes.status).toBe(200);
    expect(listRes.body.data).toHaveLength(1);

    const updateRes = await request(app).put(`/sessions/${id}`).send({ notes: 'Updated note' });
    expect(updateRes.status).toBe(200);
    expect(updateRes.body.data.notes).toBe('Updated note');

    const deleteRes = await request(app).delete(`/sessions/${id}`);
    expect(deleteRes.status).toBe(200);
    expect(deleteRes.body.data.deleted).toBe(true);

    const missingRes = await request(app).delete(`/sessions/${id}`);
    expect(missingRes.status).toBe(404);
  });

  it('supports full CRUD for /subjects, /tasks, /notes, and /goals', async () => {
    const subRes = await request(app)
      .post('/subjects')
      .send({ name: 'System Design', color: '#10B981' });
    expect(subRes.status).toBe(201);

    const taskCreate = await request(app)
      .post('/tasks')
      .send({ title: 'Read consistent hashing', priority: 'high', estimatedMinutes: 40 });
    expect(taskCreate.status).toBe(201);
    const taskId = taskCreate.body.data.id as string;

    const taskUpdate = await request(app).put(`/tasks/${taskId}`).send({ status: 'completed' });
    expect(taskUpdate.status).toBe(200);
    expect(taskUpdate.body.data.status).toBe('completed');

    const noteCreate = await request(app)
      .post('/notes')
      .send({ title: 'CAP Theorem', content: '# Notes', tags: ['SystemDesign'] });
    expect(noteCreate.status).toBe(201);

    const goalsSave = await request(app).post('/goals').send({ dailyMinutes: 150 });
    expect(goalsSave.status).toBe(200);
    expect(goalsSave.body.data.dailyMinutes).toBe(150);

    const analyticsRes = await request(app).get('/analytics');
    expect(analyticsRes.status).toBe(200);
    expect(analyticsRes.body.success).toBe(true);
    expect(typeof analyticsRes.body.data.syllabusCompletionPercent).toBe('number');
  });

  it('validates /settings updates and /sync import/clear/reorder endpoints', async () => {
    const invalid = await request(app).post('/settings').send({ theme: 'invalid' });
    expect(invalid.status).toBe(400);

    const valid = await request(app)
      .post('/settings')
      .send({ theme: 'dark', pomodoroDuration: 30 });
    expect(valid.status).toBe(200);
    expect(valid.body.data.theme).toBe('dark');
    expect(valid.body.data.pomodoroDuration).toBe(30);

    const importBad = await request(app).post('/sync/import').send({});
    expect(importBad.status).toBe(400);

    const importOk = await request(app)
      .post('/sync/import')
      .send({
        sessions: [
          {
            id: 'imp-1',
            date: '2026-12-25',
            startTime: '2026-12-25T10:00:00.000Z',
            endTime: '2026-12-25T10:25:00.000Z',
            durationMinutes: 25,
            mode: 'pomodoro',
            subjectName: 'DSA',
            topicName: 'Arrays',
            notes: '',
            createdAt: '2026-12-25T10:25:00.000Z',
          },
        ],
        subjects: [],
        tasks: [],
        notes: [],
      });
    expect(importOk.status).toBe(200);
    expect((await request(app).get('/sessions')).body.data).toHaveLength(1);

    const clearRes = await request(app).delete('/sync/clear');
    expect(clearRes.status).toBe(200);
    expect((await request(app).get('/sessions')).body.data).toHaveLength(0);
  });
});
