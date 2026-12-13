import { Router } from 'express';
import * as roadmap from '../controllers/roadmapController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/progress', requireAuth, asyncHandler(roadmap.progress));
router.put('/steps/:stepId', requireAuth, asyncHandler(roadmap.toggle));
router.delete('/:slug', requireAuth, asyncHandler(roadmap.reset));
router.get('/:slug', asyncHandler(roadmap.detail));

export default router;
