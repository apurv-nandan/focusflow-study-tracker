import { Router } from 'express';
import { createAnalyticsController } from '../controllers/analyticsController.js';
import { AuthControllerOptions, createAuthController } from '../controllers/authController.js';
import { createGoalsController } from '../controllers/goalsController.js';
import { getHealth } from '../controllers/healthController.js';
import { createNotesController } from '../controllers/notesController.js';
import { createSessionsController } from '../controllers/sessionsController.js';
import { createSettingsController } from '../controllers/settingsController.js';
import { createSubjectsController } from '../controllers/subjectsController.js';
import { createSyncController } from '../controllers/syncController.js';
import { createTasksController } from '../controllers/tasksController.js';
import { createRequireAuth, requireAdmin } from '../middleware/authMiddleware.js';
import { requireFields } from '../middleware/errorHandler.js';
import { createRateLimiter } from '../middleware/rateLimit.js';
import { StorageAdapter, storageService } from '../services/storageService.js';

export const createApiRouter = (
  storage: StorageAdapter = storageService,
  authOptions?: AuthControllerOptions
): Router => {
  const router = Router();
  const requireAuth = createRequireAuth(storage);
  const authRateLimit = createRateLimiter({ windowMs: 15 * 60_000, maxAttempts: 20 });

  const authCtrl = createAuthController(storage, authOptions);
  const settingsCtrl = createSettingsController(storage);
  const sessionsCtrl = createSessionsController(storage);
  const subjectsCtrl = createSubjectsController(storage);
  const tasksCtrl = createTasksController(storage);
  const notesCtrl = createNotesController(storage);
  const goalsCtrl = createGoalsController(storage);
  const analyticsCtrl = createAnalyticsController(storage);
  const syncCtrl = createSyncController(storage);

  router.get('/health', getHealth);

  // Public auth endpoints (rate-limited)
  router.get('/auth/config', authCtrl.getAuthConfig);
  router.post('/auth/register', authRateLimit, authCtrl.register);
  router.post('/auth/login', authRateLimit, authCtrl.login);
  router.post('/auth/google', authRateLimit, authCtrl.googleAuth);
  router.post('/auth/logout', authCtrl.logout);
  router.get('/auth/me', requireAuth, authCtrl.me);
  router.get('/auth/admin/users', requireAuth, requireAdmin, authCtrl.listUsersAdmin);

  // Protected per-user endpoints
  router.get('/settings', requireAuth, settingsCtrl.getSettings);
  router.post('/settings', requireAuth, settingsCtrl.saveSettings);

  router.get('/sessions', requireAuth, sessionsCtrl.getSessions);
  router.post(
    '/sessions',
    requireAuth,
    requireFields(['durationMinutes']),
    sessionsCtrl.createSession
  );
  router.put('/sessions/:id', requireAuth, sessionsCtrl.updateSession);
  router.delete('/sessions/:id', requireAuth, sessionsCtrl.deleteSession);

  router.get('/subjects', requireAuth, subjectsCtrl.getSubjects);
  router.put('/subjects/reorder', requireAuth, syncCtrl.reorderSubjects);
  router.post('/subjects', requireAuth, requireFields(['name']), subjectsCtrl.createSubject);
  router.put('/subjects/:id', requireAuth, subjectsCtrl.updateSubject);
  router.delete('/subjects/:id', requireAuth, subjectsCtrl.deleteSubject);

  router.get('/tasks', requireAuth, tasksCtrl.getTasks);
  router.post('/tasks', requireAuth, requireFields(['title']), tasksCtrl.createTask);
  router.put('/tasks/:id', requireAuth, tasksCtrl.updateTask);
  router.delete('/tasks/:id', requireAuth, tasksCtrl.deleteTask);

  router.get('/notes', requireAuth, notesCtrl.getNotes);
  router.post('/notes', requireAuth, notesCtrl.createNote);
  router.put('/notes/:id', requireAuth, notesCtrl.updateNote);
  router.delete('/notes/:id', requireAuth, notesCtrl.deleteNote);

  router.get('/goals', requireAuth, goalsCtrl.getGoals);
  router.post('/goals', requireAuth, goalsCtrl.saveGoals);

  router.get('/analytics', requireAuth, analyticsCtrl.getAnalytics);

  router.post('/sync/import', requireAuth, syncCtrl.importAll);
  router.delete('/sync/clear', requireAuth, syncCtrl.clearAll);

  return router;
};

export default createApiRouter();
