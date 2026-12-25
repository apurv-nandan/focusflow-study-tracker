import { Router } from 'express';
import { createAnalyticsController } from '../controllers/analyticsController.js';
import { createGoalsController } from '../controllers/goalsController.js';
import { getHealth } from '../controllers/healthController.js';
import { createNotesController } from '../controllers/notesController.js';
import { createSessionsController } from '../controllers/sessionsController.js';
import { createSettingsController } from '../controllers/settingsController.js';
import { createSubjectsController } from '../controllers/subjectsController.js';
import { createSyncController } from '../controllers/syncController.js';
import { createTasksController } from '../controllers/tasksController.js';
import { requireFields } from '../middleware/errorHandler.js';
import { StorageAdapter, storageService } from '../services/storageService.js';

export const createApiRouter = (storage: StorageAdapter = storageService): Router => {
  const router = Router();
  const settingsCtrl = createSettingsController(storage);
  const sessionsCtrl = createSessionsController(storage);
  const subjectsCtrl = createSubjectsController(storage);
  const tasksCtrl = createTasksController(storage);
  const notesCtrl = createNotesController(storage);
  const goalsCtrl = createGoalsController(storage);
  const analyticsCtrl = createAnalyticsController(storage);
  const syncCtrl = createSyncController(storage);

  router.get('/health', getHealth);

  router.get('/settings', settingsCtrl.getSettings);
  router.post('/settings', settingsCtrl.saveSettings);

  router.get('/sessions', sessionsCtrl.getSessions);
  router.post('/sessions', requireFields(['durationMinutes']), sessionsCtrl.createSession);
  router.put('/sessions/:id', sessionsCtrl.updateSession);
  router.delete('/sessions/:id', sessionsCtrl.deleteSession);

  router.get('/subjects', subjectsCtrl.getSubjects);
  router.put('/subjects/reorder', syncCtrl.reorderSubjects);
  router.post('/subjects', requireFields(['name']), subjectsCtrl.createSubject);
  router.put('/subjects/:id', subjectsCtrl.updateSubject);
  router.delete('/subjects/:id', subjectsCtrl.deleteSubject);

  router.post('/sync/import', syncCtrl.importAll);
  router.delete('/sync/clear', syncCtrl.clearAll);

  router.get('/tasks', tasksCtrl.getTasks);
  router.post('/tasks', requireFields(['title']), tasksCtrl.createTask);
  router.put('/tasks/:id', tasksCtrl.updateTask);
  router.delete('/tasks/:id', tasksCtrl.deleteTask);

  router.get('/notes', notesCtrl.getNotes);
  router.post('/notes', notesCtrl.createNote);
  router.put('/notes/:id', notesCtrl.updateNote);
  router.delete('/notes/:id', notesCtrl.deleteNote);

  router.get('/goals', goalsCtrl.getGoals);
  router.post('/goals', goalsCtrl.saveGoals);

  router.get('/analytics', analyticsCtrl.getAnalytics);

  return router;
};

export default createApiRouter();
