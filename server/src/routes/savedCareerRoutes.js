import { Router } from 'express';
import * as saved from '../controllers/savedCareerController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth);
router.get('/', asyncHandler(saved.list));
router.get('/count', asyncHandler(saved.count));
router.post('/', asyncHandler(saved.add));
router.delete('/', asyncHandler(saved.clear));
router.delete('/:slug', asyncHandler(saved.remove));

export default router;
