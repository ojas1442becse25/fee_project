import { Router } from 'express';
import * as exam from '../controllers/examController.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/', asyncHandler(exam.list));
router.get('/:id', asyncHandler(exam.detail));

export default router;
