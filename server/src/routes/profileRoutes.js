import { Router } from 'express';
import * as profile from '../controllers/profileController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(profile.getProfile));
router.put('/', asyncHandler(profile.updateProfile));

export default router;
