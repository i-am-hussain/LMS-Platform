import { Router } from 'express';
import { getConfig, getImageKitAuth } from '../controllers/config.controller.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/config', getConfig);
router.get('/imagekit/auth', protect, requireRole('educator'), getImageKitAuth);

export default router;
