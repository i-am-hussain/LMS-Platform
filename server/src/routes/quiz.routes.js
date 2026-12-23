import { Router } from 'express';
import { getCourseQuiz, submitQuizAttempt } from '../controllers/quiz.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

router.get('/', protect, getCourseQuiz);
router.post('/attempt', protect, submitQuizAttempt);

export default router;
