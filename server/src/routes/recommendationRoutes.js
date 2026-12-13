import { Router } from 'express';
import * as recommendation from '../controllers/recommendationController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

// Guests can preview recommendations; persistent history needs an account.
router.post('/preview', asyncHandler(recommendation.preview));
router.get('/latest', requireAuth, asyncHandler(recommendation.latest));

export default router;
