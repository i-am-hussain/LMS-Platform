import { Router } from 'express';
import { listWishlist, toggleWishlist } from '../controllers/study.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', listWishlist);
router.post('/:courseId', toggleWishlist);

export default router;
