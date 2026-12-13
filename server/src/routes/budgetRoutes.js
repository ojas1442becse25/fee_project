import { Router } from 'express';
import * as budget from '../controllers/budgetController.js';
import { requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.post('/preview', asyncHandler(budget.preview));

router.use(requireAuth);
router.get('/', asyncHandler(budget.list));
router.post('/', asyncHandler(budget.create));
router.get('/:id', asyncHandler(budget.detail));
router.put('/:id', asyncHandler(budget.update));
router.delete('/:id', asyncHandler(budget.remove));

export default router;
