import { Router } from 'express';
import {
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
} from '../controllers/course.controller.js';
import { optionalAuth, protect, requireRole } from '../middleware/auth.js';

const router = Router();

router.get('/', listCourses);
router.get('/:id', optionalAuth, getCourse);
router.post('/', protect, requireRole('educator'), createCourse);
router.put('/:id', protect, requireRole('educator'), updateCourse);
router.delete('/:id', protect, requireRole('educator'), deleteCourse);

export default router;
