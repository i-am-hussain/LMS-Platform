import { Router } from 'express';
import { overview, courseAnalytics } from '../controllers/educator.controller.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(protect, requireRole('educator'));
router.get('/overview', overview);
router.get('/courses/:id/analytics', courseAnalytics);

export default router;
