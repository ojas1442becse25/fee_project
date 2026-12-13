import { Router } from 'express';
import * as college from '../controllers/collegeController.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/', asyncHandler(college.list));
router.get('/options', asyncHandler(college.options));
router.get('/:id', asyncHandler(college.detail));

export default router;
