import { Router } from 'express';
import * as ai from '../controllers/aiController.js';
import { requireAuth } from '../middleware/auth.js';
import { rateLimitAI } from '../middleware/security.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/status', ai.status);

router.get('/counsellor/conversations', requireAuth, asyncHandler(ai.listConversations));
router.post('/counsellor/conversations', requireAuth, asyncHandler(ai.createConversation));
router.get('/counsellor/conversations/:id', requireAuth, asyncHandler(ai.getConversation));
router.delete('/counsellor/conversations/:id', requireAuth, asyncHandler(ai.deleteConversation));
router.post('/counsellor/conversations/:id/messages', requireAuth, rateLimitAI, asyncHandler(ai.sendMessage));

router.post('/recommendations/insights', rateLimitAI, asyncHandler(ai.recommendationInsights));
router.post('/explain-match', rateLimitAI, asyncHandler(ai.explainMatch));

router.post('/roadmaps/generate', rateLimitAI, asyncHandler(ai.generateRoadmap));
router.get('/roadmaps/saved', requireAuth, asyncHandler(ai.listSavedRoadmaps));
router.post('/roadmaps/saved', requireAuth, asyncHandler(ai.saveRoadmap));
router.delete('/roadmaps/saved/:id', requireAuth, asyncHandler(ai.deleteSavedRoadmap));

router.post('/switch', rateLimitAI, asyncHandler(ai.switchGuidance));
router.post('/compare', rateLimitAI, asyncHandler(ai.compareSummary));

export default router;
