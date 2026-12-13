import * as adminService from '../services/adminService.js';
import * as catalogService from '../services/catalogService.js';
import * as careerService from '../services/careerService.js';
import { readNumber, pagination } from '../utils/validation.js';

const idParam = (req, field) => readNumber(req.params.id, { field, min: 1, integer: true });

export async function dashboard(_req, res) {
  res.json(await adminService.dashboard());
}

export async function auditLogs(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  const data = await adminService.auditLogs({ limit, offset });
  res.json({ ...data, page, pages: Math.max(1, Math.ceil(data.total / limit)) });
}

// Careers -------------------------------------------------------------
export async function careers(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  res.json(await adminService.careers({ q: String(req.query.q ?? ''), page, limit, offset }));
}

export async function career(req, res) {
  res.json(await adminService.career(idParam(req, 'Career id')));
}

export async function createCareer(req, res) {
  res.status(201).json(await adminService.createCareer(req.body));
}

export async function updateCareer(req, res) {
  res.json(await adminService.updateCareer(idParam(req, 'Career id'), req.user.id, req.body));
}

export async function deleteCareer(req, res) {
  res.json(await adminService.deleteCareer(idParam(req, 'Career id')));
}

// Categories ----------------------------------------------------------
export async function categories(_req, res) {
  res.json(await adminService.categories());
}

export async function createCategory(req, res) {
  const id = await adminService.createCategory(req.body);
  res.status(201).json({ categoryId: id });
}

export async function updateCategory(req, res) {
  res.json(await adminService.updateCategory(idParam(req, 'Category id'), req.body));
}

export async function deleteCategory(req, res) {
  res.json(await adminService.deleteCategory(idParam(req, 'Category id')));
}

// Skills --------------------------------------------------------------
export async function skills(_req, res) {
  res.json(await adminService.skills());
}

export async function createSkill(req, res) {
  const id = await adminService.createSkill(req.body);
  res.status(201).json({ skillId: id });
}

export async function updateSkill(req, res) {
  res.json(await adminService.updateSkill(idParam(req, 'Skill id'), req.body));
}

export async function deleteSkill(req, res) {
  res.json(await adminService.deleteSkill(idParam(req, 'Skill id')));
}

// Roadmaps ------------------------------------------------------------
export async function roadmap(req, res) {
  res.json(await adminService.roadmap(idParam(req, 'Career id')));
}

export async function saveRoadmap(req, res) {
  res.json(await adminService.saveRoadmap(idParam(req, 'Career id'), req.body));
}

// Colleges ------------------------------------------------------------
export async function colleges(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  res.json(await adminService.colleges({ q: String(req.query.q ?? ''), page, limit, offset }));
}

export async function college(req, res) {
  res.json(await adminService.college(idParam(req, 'College id')));
}

export async function createCollege(req, res) {
  res.status(201).json(await adminService.createCollege(req.body));
}

export async function updateCollege(req, res) {
  res.json(await adminService.updateCollege(idParam(req, 'College id'), req.body));
}

export async function deleteCollege(req, res) {
  res.json(await adminService.deleteCollege(idParam(req, 'College id')));
}

// Courses -------------------------------------------------------------
export async function courses(_req, res) {
  res.json(await adminService.courses());
}

export async function createCourse(req, res) {
  const id = await adminService.createCourse(req.body);
  res.status(201).json({ courseId: id });
}

export async function updateCourse(req, res) {
  res.json(await adminService.updateCourse(idParam(req, 'Course id'), req.body));
}

export async function deleteCourse(req, res) {
  res.json(await adminService.deleteCourse(idParam(req, 'Course id')));
}

// Exams ---------------------------------------------------------------
export async function exams(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  res.json(await adminService.exams({ q: String(req.query.q ?? ''), page, limit, offset }));
}

export async function createExam(req, res) {
  const id = await adminService.createExam(req.body);
  res.status(201).json({ examId: id });
}

export async function updateExam(req, res) {
  res.json(await adminService.updateExam(idParam(req, 'Exam id'), req.body));
}

export async function deleteExam(req, res) {
  res.json(await adminService.deleteExam(idParam(req, 'Exam id')));
}

// Scholarships --------------------------------------------------------
export async function scholarships(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  res.json(await adminService.scholarships({ q: String(req.query.q ?? ''), page, limit, offset }));
}

export async function createScholarship(req, res) {
  res.status(201).json(await adminService.createScholarship(req.body));
}

export async function updateScholarship(req, res) {
  res.json(await adminService.updateScholarship(idParam(req, 'Scholarship id'), req.body));
}

export async function deleteScholarship(req, res) {
  res.json(await adminService.deleteScholarship(idParam(req, 'Scholarship id')));
}

// Reference data for admin forms -------------------------------------
export async function options(_req, res) {
  const [meta, courses, examList] = await Promise.all([
    careerService.meta(),
    catalogService.courses(),
    catalogService.exams({ page: 1, limit: 100, offset: 0 }),
  ]);
  res.json({
    categories: meta.categories,
    streams: meta.streams,
    skills: meta.skills,
    courses,
    exams: examList.items.map((exam) => ({ examId: exam.examId, name: exam.name })),
    interests: ['Technology', 'Design', 'Business', 'Artificial Intelligence', 'Biology', 'Finance',
      'Law', 'Gaming', 'Government Services', 'Cyber Security', 'Data Analysis', 'Creative Arts',
      'Mathematics', 'Medicine', 'Communication'],
  });
}
