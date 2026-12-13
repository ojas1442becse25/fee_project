import * as adminRepo from '../repositories/adminRepo.js';
import { badRequest, notFound } from '../utils/http.js';
import {
  readBoolean, readEnum, readNumber, readString, readStringArray, SLUG_RE,
} from '../utils/validation.js';

const GROWTH = ['Moderate', 'High', 'Very High'];
const DIFFICULTY = ['Low', 'Medium', 'High'];
const INSTITUTION_TYPES = ['Government', 'Private', 'Deemed', 'Autonomous'];
const SCHOLARSHIP_CATEGORIES = ['Merit', 'Need-based', 'Girls', 'Minority', 'Sports', 'Research', 'Demo'];
const SCHOLARSHIP_LEVELS = ['10th', '11th', '12th', 'UG', 'PG', 'Doctoral'];
const SCHOLARSHIP_STREAMS = ['All', 'PCM', 'PCB', 'Commerce', 'Arts'];
const SKILL_TYPES = ['technical', 'soft', 'domain'];
const COURSE_LEVELS = ['UG', 'PG', 'Diploma', 'Doctoral'];

const slugify = (value) => String(value ?? '')
  .toLowerCase()
  .replace(/[^a-z0-9]+/g, '-')
  .replace(/^-+|-+$/g, '')
  .slice(0, 100);

function readSlug(value, { field = 'Slug', required = false, fallback = null } = {}) {
  const raw = String(value ?? '').trim();
  const candidate = raw || (required ? '' : slugify(fallback ?? ''));
  if (!candidate) {
    if (required) throw badRequest(`${field} is required.`, { field });
    return slugify(fallback ?? '');
  }
  if (!SLUG_RE.test(candidate)) {
    throw badRequest(`${field} may only contain lowercase letters, numbers and hyphens.`, { field });
  }
  return candidate;
}

function readOptionalNumber(value, options) {
  if (value === '' || value === null || value === undefined) return null;
  return readNumber(value, { ...options, required: false });
}

function validateSteps(steps) {
  if (!Array.isArray(steps) || !steps.length) {
    throw badRequest('Add at least one roadmap step.', { field: 'steps' });
  }
  if (steps.length > 20) throw badRequest('A roadmap can contain at most 20 steps.', { field: 'steps' });
  return steps.map((step, index) => ({
    id: step.id ? readNumber(step.id, { field: `Step ${index + 1} id`, min: 1, integer: true }) : null,
    title: readString(step.title, { field: `Step ${index + 1} title`, min: 3, max: 120 }),
    description: readString(step.description, { field: `Step ${index + 1} description`, min: 5, max: 2000 }),
    resource: step.resource
      ? readString(step.resource, { field: `Step ${index + 1} resource`, max: 255, required: false })
      : null,
    activity: step.activity
      ? readString(step.activity, { field: `Step ${index + 1} activity`, max: 255, required: false })
      : null,
    durationWeeks: readNumber(step.durationWeeks, {
      field: `Step ${index + 1} duration`, min: 1, max: 104, required: false, defaultValue: 4,
    }),
  }));
}

// ---------------------------------------------------------------------
// Dashboard
// ---------------------------------------------------------------------
export async function dashboard() {
  const stats = await adminRepo.stats();
  const logs = await adminRepo.auditLogs({ limit: 8, offset: 0 });
  return { stats, recentLogs: logs.rows };
}

export async function auditLogs({ limit, offset }) {
  const { rows, total } = await adminRepo.auditLogs({ limit, offset });
  return { items: rows, total, limit, offset };
}

// ---------------------------------------------------------------------
// Careers
// ---------------------------------------------------------------------
export async function careers(params) {
  const { rows, total } = await adminRepo.listCareers(params);
  return {
    items: rows.map((row) => ({
      careerId: row.career_id,
      title: row.title,
      slug: row.slug,
      categoryId: row.category_id,
      category: row.category,
      minimumMarks: Number(row.minimum_marks),
      salaryMin: Number(row.salary_min),
      salaryMax: Number(row.salary_max),
      growth: row.growth,
      difficulty: row.difficulty,
      isDemo: Boolean(row.is_demo),
      skillCount: Number(row.skill_count),
      stepCount: Number(row.step_count),
    })),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function career(id) {
  const row = await adminRepo.careerById(id);
  if (!row) throw notFound('Career not found.');
  return row;
}

function validateCareer(payload, { partial = false } = {}) {
  const title = readString(payload.title, { field: 'Title', min: 2, max: 100 });
  const slug = readSlug(payload.slug, { field: 'Slug', fallback: title });
  const categoryId = readNumber(payload.categoryId, {
    field: 'Category', min: 1, integer: true,
  });
  return {
    title,
    slug,
    categoryId,
    description: readString(payload.description, { field: 'Description', min: 20, max: 2000 }),
    eligibility: readString(payload.eligibility, { field: 'Eligibility', min: 10, max: 1000 }),
    qualifications: readString(payload.qualifications, { field: 'Qualifications', min: 5, max: 1000 }),
    minimumMarks: readNumber(payload.minimumMarks, { field: 'Minimum marks', min: 0, max: 100, integer: true }),
    salaryMin: readNumber(payload.salaryMin, { field: 'Salary min', min: 0, max: 1000 }),
    salaryMax: readNumber(payload.salaryMax, { field: 'Salary max', min: 0, max: 1000 }),
    durationYears: readNumber(payload.durationYears, { field: 'Duration', min: 0.5, max: 10, required: false, defaultValue: 4 }),
    growth: readEnum(payload.growth, GROWTH, 'Growth', { required: false, defaultValue: 'High' }),
    difficulty: readEnum(payload.difficulty, DIFFICULTY, 'Difficulty', { required: false, defaultValue: 'Medium' }),
    isDemo: readBoolean(payload.isDemo, true),
    streams: readStringArray(payload.streams, { field: 'streams', max: 5 }),
    skills: readStringArray(payload.skills, { field: 'skills', max: 12 }),
    tools: readStringArray(payload.tools, { field: 'tools', max: 15 }),
    interests: readStringArray(payload.interests, { field: 'interests', max: 15 }),
    exams: readStringArray(payload.exams, { field: 'exams', max: 10 }),
    courses: readStringArray(payload.courses, { field: 'courses', max: 10 }),
    related: readStringArray(payload.related, { field: 'related careers', max: 8 }),
    partial,
  };
}

export async function createCareer(payload) {
  return adminRepo.createCareer(validateCareer(payload));
}

export async function updateCareer(id, actorId, payload) {
  const data = validateCareer(payload);
  const updated = await adminRepo.updateCareer(id, actorId, data);
  if (!updated) throw notFound('Career not found.');
  return updated;
}

export async function deleteCareer(id) {
  const deleted = await adminRepo.deleteCareer(id);
  if (!deleted) throw notFound('Career not found.');
  return { deleted: true, careerId: id };
}

// ---------------------------------------------------------------------
// Categories and skills
// ---------------------------------------------------------------------
export async function categories() {
  const rows = await adminRepo.listCategories();
  return {
    items: rows.map((row) => ({
      categoryId: row.category_id,
      name: row.name,
      slug: row.slug,
      description: row.description,
      careerCount: Number(row.career_count),
    })),
  };
}

function validateCategory(payload) {
  const name = readString(payload.name, { field: 'Category name', min: 2, max: 60 });
  return {
    name,
    slug: readSlug(payload.slug, { field: 'Category slug', fallback: name }),
    description: payload.description
      ? readString(payload.description, { field: 'Description', max: 255, required: false })
      : null,
  };
}

export async function createCategory(payload) {
  return adminRepo.createCategory(validateCategory(payload));
}

export async function updateCategory(id, payload) {
  const updated = await adminRepo.updateCategory(id, validateCategory(payload));
  if (!updated) throw notFound('Category not found.');
  return { updated: true, categoryId: id };
}

export async function deleteCategory(id) {
  const deleted = await adminRepo.deleteCategory(id);
  if (!deleted) throw notFound('Category not found.');
  return { deleted: true, categoryId: id };
}

export async function skills() {
  const rows = await adminRepo.listSkills();
  return {
    items: rows.map((row) => ({
      skillId: row.skill_id,
      name: row.name,
      skillType: row.skill_type,
      careerCount: Number(row.career_count),
    })),
  };
}

function validateSkill(payload) {
  return {
    name: readString(payload.name, { field: 'Skill name', min: 2, max: 60 }),
    skillType: readEnum(payload.skillType, SKILL_TYPES, 'Skill type', {
      required: false, defaultValue: 'technical',
    }),
  };
}

export async function createSkill(payload) {
  return adminRepo.createSkill(validateSkill(payload));
}

export async function updateSkill(id, payload) {
  const updated = await adminRepo.updateSkill(id, validateSkill(payload));
  if (!updated) throw notFound('Skill not found.');
  return { updated: true, skillId: id };
}

export async function deleteSkill(id) {
  const deleted = await adminRepo.deleteSkill(id);
  if (!deleted) throw notFound('Skill not found.');
  return { deleted: true, skillId: id };
}

// ---------------------------------------------------------------------
// Roadmaps
// ---------------------------------------------------------------------
export async function roadmap(careerId) {
  const data = await adminRepo.roadmapByCareerId(careerId);
  return {
    roadmap: data.roadmap
      ? {
          roadmapId: data.roadmap.roadmap_id,
          title: data.roadmap.title,
          description: data.roadmap.description,
        }
      : null,
    steps: data.steps.map((step) => ({
      id: step.step_id,
      stepNo: step.step_no,
      title: step.title,
      description: step.description,
      resource: step.resource,
      activity: step.activity,
      durationWeeks: step.duration_weeks,
    })),
  };
}

export async function saveRoadmap(careerId, payload) {
  const title = readString(payload.title, { field: 'Roadmap title', min: 3, max: 120 });
  const description = payload.description
    ? readString(payload.description, { field: 'Roadmap description', max: 400, required: false })
    : null;
  const steps = validateSteps(payload.steps);
  await adminRepo.saveRoadmap(careerId, { title, description, steps });
  return roadmap(careerId);
}

// ---------------------------------------------------------------------
// Colleges
// ---------------------------------------------------------------------
export async function colleges(params) {
  const { rows, total } = await adminRepo.listColleges(params);
  return {
    items: rows.map((row) => ({
      collegeId: row.college_id,
      name: row.name,
      state: row.state,
      city: row.city,
      institutionType: row.institution_type,
      feeMin: row.fee_min !== null ? Number(row.fee_min) : null,
      feeMax: row.fee_max !== null ? Number(row.fee_max) : null,
      website: row.website,
      isDemo: Boolean(row.is_demo),
      notes: row.notes,
      courseCount: Number(row.course_count),
    })),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function college(id) {
  const row = await adminRepo.collegeById(id);
  if (!row) throw notFound('College not found.');
  return row;
}

function validateCollege(payload) {
  const courses = Array.isArray(payload.courses) ? payload.courses : [];
  if (courses.length > 20) throw badRequest('Select at most 20 courses.', { field: 'courses' });
  return {
    name: readString(payload.name, { field: 'College name', min: 3, max: 150 }),
    state: readString(payload.state, { field: 'State', min: 2, max: 60 }),
    city: readString(payload.city, { field: 'City', min: 2, max: 60 }),
    institutionType: readEnum(payload.institutionType, INSTITUTION_TYPES, 'Institution type'),
    feeMin: readOptionalNumber(payload.feeMin, { field: 'Minimum fee', min: 0, max: 10000000 }),
    feeMax: readOptionalNumber(payload.feeMax, { field: 'Maximum fee', min: 0, max: 10000000 }),
    website: payload.website
      ? readString(payload.website, { field: 'Website', max: 200, required: false })
      : null,
    notes: payload.notes
      ? readString(payload.notes, { field: 'Notes', max: 400, required: false })
      : null,
    isDemo: readBoolean(payload.isDemo, true),
    courses: courses.map((course, index) => ({
      courseId: readNumber(course.courseId, { field: `Course ${index + 1}`, min: 1, integer: true }),
      annualFee: readOptionalNumber(course.annualFee, { field: `Course ${index + 1} fee`, min: 0, max: 10000000 }),
      seats: readOptionalNumber(course.seats, { field: `Course ${index + 1} seats`, min: 0, max: 100000, integer: true }),
      examIds: Array.isArray(course.examIds)
        ? course.examIds.map((examId, examIndex) => readNumber(examId, {
            field: `Course ${index + 1} exam ${examIndex + 1}`, min: 1, integer: true,
          }))
        : [],
    })),
  };
}

export async function createCollege(payload) {
  return adminRepo.createCollege(validateCollege(payload));
}

export async function updateCollege(id, payload) {
  const updated = await adminRepo.updateCollege(id, validateCollege(payload));
  if (!updated) throw notFound('College not found.');
  return updated;
}

export async function deleteCollege(id) {
  const deleted = await adminRepo.deleteCollege(id);
  if (!deleted) throw notFound('College not found.');
  return { deleted: true, collegeId: id };
}

// ---------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------
export async function courses() {
  const rows = await adminRepo.listCourses();
  return {
    items: rows.map((row) => ({
      courseId: row.course_id,
      name: row.name,
      level: row.level,
      durationYears: Number(row.duration_years),
      collegeCount: Number(row.college_count),
      careerCount: Number(row.career_count),
    })),
  };
}

function validateCourse(payload) {
  return {
    name: readString(payload.name, { field: 'Course name', min: 2, max: 120 }),
    level: readEnum(payload.level, COURSE_LEVELS, 'Course level', { required: false, defaultValue: 'UG' }),
    durationYears: readNumber(payload.durationYears, {
      field: 'Duration', min: 0.5, max: 10, required: false, defaultValue: 3,
    }),
  };
}

export async function createCourse(payload) {
  return adminRepo.createCourse(validateCourse(payload));
}

export async function updateCourse(id, payload) {
  const updated = await adminRepo.updateCourse(id, validateCourse(payload));
  if (!updated) throw notFound('Course not found.');
  return { updated: true, courseId: id };
}

export async function deleteCourse(id) {
  const deleted = await adminRepo.deleteCourse(id);
  if (!deleted) throw notFound('Course not found.');
  return { deleted: true, courseId: id };
}

// ---------------------------------------------------------------------
// Exams
// ---------------------------------------------------------------------
export async function exams(params) {
  const { rows, total } = await adminRepo.listExams(params);
  return {
    items: rows.map((row) => ({
      examId: row.exam_id,
      name: row.name,
      fullName: row.full_name,
      website: row.website,
      eligibility: row.eligibility,
      description: row.description,
      careerCount: Number(row.career_count),
    })),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

function validateExam(payload) {
  return {
    name: readString(payload.name, { field: 'Exam name', min: 2, max: 40 }),
    fullName: readString(payload.fullName, { field: 'Full name', min: 5, max: 160 }),
    website: payload.website
      ? readString(payload.website, { field: 'Website', max: 200, required: false })
      : null,
    eligibility: readString(payload.eligibility, { field: 'Eligibility', min: 10, max: 400 }),
    description: readString(payload.description, { field: 'Description', min: 10, max: 400 }),
  };
}

export async function createExam(payload) {
  return adminRepo.createExam(validateExam(payload));
}

export async function updateExam(id, payload) {
  const updated = await adminRepo.updateExam(id, validateExam(payload));
  if (!updated) throw notFound('Exam not found.');
  return { updated: true, examId: id };
}

export async function deleteExam(id) {
  const deleted = await adminRepo.deleteExam(id);
  if (!deleted) throw notFound('Exam not found.');
  return { deleted: true, examId: id };
}

// ---------------------------------------------------------------------
// Scholarships
// ---------------------------------------------------------------------
export async function scholarships(params) {
  const { rows, total } = await adminRepo.listScholarships(params);
  return {
    items: rows.map((row) => ({
      scholarshipId: row.scholarship_id,
      name: row.name,
      provider: row.provider,
      category: row.category,
      educationLevel: row.education_level,
      stream: row.stream,
      amount: row.amount !== null ? Number(row.amount) : null,
      isVerified: Boolean(row.is_verified),
      officialUrl: row.official_url,
      savedCount: Number(row.saved_count),
    })),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

function validateScholarship(payload) {
  return {
    name: readString(payload.name, { field: 'Scholarship name', min: 3, max: 160 }),
    provider: readString(payload.provider, { field: 'Provider', min: 2, max: 120 }),
    category: readEnum(payload.category, SCHOLARSHIP_CATEGORIES, 'Category', {
      required: false, defaultValue: 'Demo',
    }),
    educationLevel: readEnum(payload.educationLevel, SCHOLARSHIP_LEVELS, 'Education level'),
    stream: readEnum(payload.stream, SCHOLARSHIP_STREAMS, 'Stream', { required: false, defaultValue: 'All' }),
    eligibility: readString(payload.eligibility, { field: 'Eligibility', min: 10, max: 400 }),
    amount: readOptionalNumber(payload.amount, { field: 'Amount', min: 0, max: 10000000 }),
    isVerified: readBoolean(payload.isVerified, false),
    officialUrl: payload.officialUrl
      ? readString(payload.officialUrl, { field: 'Official URL', max: 200, required: false })
      : null,
    notes: payload.notes
      ? readString(payload.notes, { field: 'Notes', max: 400, required: false })
      : null,
    courseIds: Array.isArray(payload.courseIds)
      ? payload.courseIds.map((courseId) => readNumber(courseId, { field: 'Course', min: 1, integer: true }))
      : [],
  };
}

export async function createScholarship(payload) {
  const id = await adminRepo.createScholarship(validateScholarship(payload));
  return { scholarshipId: id };
}

export async function updateScholarship(id, payload) {
  const updated = await adminRepo.updateScholarship(id, validateScholarship(payload));
  if (!updated) throw notFound('Scholarship not found.');
  return { updated: true, scholarshipId: id };
}

export async function deleteScholarship(id) {
  const deleted = await adminRepo.deleteScholarship(id);
  if (!deleted) throw notFound('Scholarship not found.');
  return { deleted: true, scholarshipId: id };
}
