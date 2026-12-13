import { Router } from 'express';
import * as career from '../controllers/careerController.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/', asyncHandler(career.list));
router.get('/meta', asyncHandler(career.meta));
router.get('/stats', asyncHandler(career.stats));
router.get('/featured', asyncHandler(career.featured));
router.get('/compare', asyncHandler(career.compare));
router.post('/switch', asyncHandler(career.switching));
router.get('/:slug/backup', asyncHandler(career.backup));
router.get('/:slug', asyncHandler(career.detail));

export default router;
