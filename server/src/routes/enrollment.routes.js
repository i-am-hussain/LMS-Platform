import { Router } from 'express';
import { enroll, myEnrollments, updateProgress, checkCoupon } from '../controllers/enrollment.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/mine', myEnrollments);
router.post('/', enroll);
router.post('/coupon', checkCoupon);
router.patch('/:courseId/progress', updateProgress);

export default router;
