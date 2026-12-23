import { Router } from 'express';
import { listReviews, createReview, deleteReview } from '../controllers/community.controller.js';
import { optionalAuth, protect } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

router.get('/', optionalAuth, listReviews);
router.post('/', protect, createReview);
router.delete('/:reviewId', protect, deleteReview);

export default router;
