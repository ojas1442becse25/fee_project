import { Router } from 'express';
import * as scholarship from '../controllers/scholarshipController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/', asyncHandler(scholarship.list));
router.get('/options', asyncHandler(scholarship.options));
router.get('/saved', requireAuth, asyncHandler(scholarship.saved));
router.post('/saved/:id', requireAuth, asyncHandler(scholarship.save));
router.delete('/saved/:id', requireAuth, asyncHandler(scholarship.unsave));
router.get('/:id', asyncHandler(scholarship.detail));

export default router;
