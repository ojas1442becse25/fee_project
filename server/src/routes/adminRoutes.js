import { Router } from 'express';
import * as admin from '../controllers/adminController.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { asyncHandler } from '../utils/http.js';

const router = Router();

router.use(requireAuth, requireAdmin);

router.get('/stats', asyncHandler(admin.dashboard));
router.get('/audit-logs', asyncHandler(admin.auditLogs));
router.get('/options', asyncHandler(admin.options));

router.get('/careers', asyncHandler(admin.careers));
router.post('/careers', asyncHandler(admin.createCareer));
router.get('/careers/:id', asyncHandler(admin.career));
router.put('/careers/:id', asyncHandler(admin.updateCareer));
router.delete('/careers/:id', asyncHandler(admin.deleteCareer));
router.get('/careers/:id/roadmap', asyncHandler(admin.roadmap));
router.put('/careers/:id/roadmap', asyncHandler(admin.saveRoadmap));

router.get('/categories', asyncHandler(admin.categories));
router.post('/categories', asyncHandler(admin.createCategory));
router.put('/categories/:id', asyncHandler(admin.updateCategory));
router.delete('/categories/:id', asyncHandler(admin.deleteCategory));

router.get('/skills', asyncHandler(admin.skills));
router.post('/skills', asyncHandler(admin.createSkill));
router.put('/skills/:id', asyncHandler(admin.updateSkill));
router.delete('/skills/:id', asyncHandler(admin.deleteSkill));

router.get('/colleges', asyncHandler(admin.colleges));
router.post('/colleges', asyncHandler(admin.createCollege));
router.get('/colleges/:id', asyncHandler(admin.college));
router.put('/colleges/:id', asyncHandler(admin.updateCollege));
router.delete('/colleges/:id', asyncHandler(admin.deleteCollege));

router.get('/courses', asyncHandler(admin.courses));
router.post('/courses', asyncHandler(admin.createCourse));
router.put('/courses/:id', asyncHandler(admin.updateCourse));
router.delete('/courses/:id', asyncHandler(admin.deleteCourse));

router.get('/exams', asyncHandler(admin.exams));
router.post('/exams', asyncHandler(admin.createExam));
router.put('/exams/:id', asyncHandler(admin.updateExam));
router.delete('/exams/:id', asyncHandler(admin.deleteExam));

router.get('/scholarships', asyncHandler(admin.scholarships));
router.post('/scholarships', asyncHandler(admin.createScholarship));
router.put('/scholarships/:id', asyncHandler(admin.updateScholarship));
router.delete('/scholarships/:id', asyncHandler(admin.deleteScholarship));

export default router;
