import { Router } from 'express';
import * as auth from '../controllers/authController.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimitAuth } from '../middleware/security.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.post('/register', rateLimitAuth, asyncHandler(auth.register));
router.post('/login', rateLimitAuth, asyncHandler(auth.login));
router.post('/logout', asyncHandler(auth.logout));
router.get('/me', requireAuth, asyncHandler(auth.me));

export default router;
