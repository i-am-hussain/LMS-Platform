import { Router } from 'express';
import { overview, courseAnalytics } from '../controllers/educator.controller.js';
import { getEducatorQuiz, saveEducatorQuiz } from '../controllers/quiz.controller.js';
import {
  listCoupons,
  createCoupon,
  toggleCoupon,
  deleteCoupon,
} from '../controllers/educatorExtras.controller.js';
import { protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.use(protect, requireRole('educator'));
router.get('/overview', overview);
router.get('/courses/:id/analytics', courseAnalytics);
router.get('/courses/:id/quiz', getEducatorQuiz);
router.put('/courses/:id/quiz', saveEducatorQuiz);
router.get('/courses/:id/coupons', listCoupons);
router.post('/courses/:id/coupons', createCoupon);
router.patch('/courses/:id/coupons/:couponId', toggleCoupon);
router.delete('/courses/:id/coupons/:couponId', deleteCoupon);

export default router;
