import { Router } from 'express';
import { sync, me, updateMe } from '../controllers/auth.controller.js';
import { protect, verifyClerk } from '../middleware/auth.js';

const router = Router();

router.post('/sync', verifyClerk, sync);
router.get('/me', protect, me);
router.patch('/me', protect, updateMe);

export default router;
