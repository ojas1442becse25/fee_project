import { Router } from 'express';
import * as assessment from '../controllers/assessmentController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(assessment.history));
router.post('/', asyncHandler(assessment.create));
router.get('/:id', asyncHandler(assessment.detail));
router.get('/:id/answers', asyncHandler(assessment.answers));

export default router;
