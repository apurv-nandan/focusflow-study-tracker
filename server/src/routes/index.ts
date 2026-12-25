import { Router } from 'express';
import { getAnalytics } from '../controllers/analyticsController.js';
import { getHealth } from '../controllers/healthController.js';
import {
  createSession,
  deleteSession,
  getSessions,
  updateSession,
} from '../controllers/sessionsController.js';
import { getSettings, saveSettings } from '../controllers/settingsController.js';
import {
  createSubject,
  deleteSubject,
  getSubjects,
  updateSubject,
} from '../controllers/subjectsController.js';
import { requireFields } from '../middleware/errorHandler.js';

const router = Router();

router.get('/health', getHealth);

router.get('/settings', getSettings);
router.post('/settings', saveSettings);

router.get('/sessions', getSessions);
router.post('/sessions', requireFields(['durationMinutes']), createSession);
router.put('/sessions/:id', updateSession);
router.delete('/sessions/:id', deleteSession);

router.get('/subjects', getSubjects);
router.post('/subjects', requireFields(['name']), createSubject);
router.put('/subjects/:id', updateSubject);
router.delete('/subjects/:id', deleteSubject);

router.get('/analytics', getAnalytics);

export default router;
