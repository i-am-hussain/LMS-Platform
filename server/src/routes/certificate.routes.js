import { Router } from 'express';
import { myCertificates, getCertificate, verifyCertificate } from '../controllers/certificate.controller.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/mine', protect, myCertificates);
router.get('/verify/:code', verifyCertificate);
router.get('/:courseId', protect, getCertificate);

export default router;
