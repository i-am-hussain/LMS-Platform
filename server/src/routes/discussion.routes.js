import { Router } from 'express';
import { listDiscussions, createDiscussion, deleteDiscussion } from '../controllers/community.controller.js';
import { optionalAuth, protect } from '../middleware/auth.js';

const router = Router({ mergeParams: true });

router.get('/', optionalAuth, listDiscussions);
router.post('/', protect, createDiscussion);
router.delete('/:discussionId', protect, deleteDiscussion);

export default router;
