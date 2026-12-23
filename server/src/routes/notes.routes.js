import { Router } from 'express';
import { listNotes, saveNote, deleteNote, toggleBookmark } from '../controllers/study.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.use(protect);
router.get('/', listNotes);
router.put('/', saveNote);
router.delete('/:id', deleteNote);
router.post('/bookmarks', toggleBookmark);

export default router;
