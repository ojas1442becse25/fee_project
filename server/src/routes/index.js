import { Router } from 'express';
import { checkDatabase } from '../config/db.js';
import authRoutes from './authRoutes.js';
import profileRoutes from './profileRoutes.js';
import careerRoutes from './careerRoutes.js';
import recommendationRoutes from './recommendationRoutes.js';
import assessmentRoutes from './assessmentRoutes.js';
import savedCareerRoutes from './savedCareerRoutes.js';
import roadmapRoutes from './roadmapRoutes.js';
import collegeRoutes from './collegeRoutes.js';
import examRoutes from './examRoutes.js';
import scholarshipRoutes from './scholarshipRoutes.js';
import budgetRoutes from './budgetRoutes.js';
import adminRoutes from './adminRoutes.js';
import aiRoutes from './aiRoutes.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/health', asyncHandler(async (_req, res) => {
  const info = await checkDatabase();
  res.json({ status: 'ok', database: info.db, mysql: info.version });
}));

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/careers', careerRoutes);
router.use('/recommendations', recommendationRoutes);
router.use('/assessments', assessmentRoutes);
router.use('/saved-careers', savedCareerRoutes);
router.use('/roadmaps', roadmapRoutes);
router.use('/colleges', collegeRoutes);
router.use('/exams', examRoutes);
router.use('/scholarships', scholarshipRoutes);
router.use('/budgets', budgetRoutes);
router.use('/admin', adminRoutes);
router.use('/ai', aiRoutes);

export default router;
