import * as catalog from '../repositories/catalogRepo.js';
import { notFound } from '../utils/http.js';

const splitList = (value) => (typeof value === 'string' && value ? value.split(', ').filter(Boolean) : []);

function mapCollege(row) {
  return {
    collegeId: row.college_id,
    name: row.name,
    state: row.state,
    city: row.city,
    institutionType: row.institution_type,
    feeMin: row.fee_min !== null ? Number(row.fee_min) : null,
    feeMax: row.fee_max !== null ? Number(row.fee_max) : null,
    annualFeeMin: row.annual_fee_min !== null ? Number(row.annual_fee_min) : null,
    website: row.website,
    isDemo: Boolean(row.is_demo),
    notes: row.notes,
    courses: splitList(row.courses),
    exams: splitList(row.exams),
  };
}

export async function colleges(params) {
  const { rows, total } = await catalog.listColleges(params);
  return {
    items: rows.map(mapCollege),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function collegeDetail(id) {
  const college = await catalog.collegeDetail(id);
  if (!college) throw notFound('College not found.');
  return college;
}

export async function collegeOptions() {
  return catalog.collegeFilterOptions();
}

function mapExam(row) {
  return {
    examId: row.exam_id,
    name: row.name,
    fullName: row.full_name,
    website: row.website,
    eligibility: row.eligibility,
    description: row.description,
    careerCount: Number(row.career_count ?? 0),
    careers: splitList(row.careers),
  };
}

export async function exams(params) {
  const { rows, total } = await catalog.listExams(params);
  return {
    items: rows.map(mapExam),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function examDetail(id) {
  const exam = await catalog.examDetail(id);
  if (!exam) throw notFound('Entrance exam not found.');
  return exam;
}

function mapScholarship(row, savedIds = []) {
  return {
    scholarshipId: row.scholarship_id,
    name: row.name,
    provider: row.provider,
    category: row.category,
    educationLevel: row.education_level,
    stream: row.stream,
    eligibility: row.eligibility,
    amount: row.amount !== null ? Number(row.amount) : null,
    isVerified: Boolean(row.is_verified),
    officialUrl: row.official_url,
    notes: row.notes,
    eligibleCourses: splitList(row.eligible_courses),
    saved: savedIds.includes(row.scholarship_id),
  };
}

export async function scholarships(params, userId = 0) {
  const { rows, total } = await catalog.listScholarships(params);
  const savedIds = await catalog.savedScholarshipIds(userId);
  return {
    items: rows.map((row) => mapScholarship(row, savedIds)),
    total,
    page: params.page,
    limit: params.limit,
    pages: Math.max(1, Math.ceil(total / params.limit)),
  };
}

export async function scholarshipDetail(id, userId = 0) {
  const scholarship = await catalog.scholarshipDetail(id);
  if (!scholarship) throw notFound('Scholarship not found.');
  const savedIds = await catalog.savedScholarshipIds(userId);
  return {
    scholarshipId: scholarship.scholarship_id,
    name: scholarship.name,
    provider: scholarship.provider,
    category: scholarship.category,
    educationLevel: scholarship.education_level,
    stream: scholarship.stream,
    eligibility: scholarship.eligibility,
    amount: scholarship.amount !== null ? Number(scholarship.amount) : null,
    isVerified: Boolean(scholarship.is_verified),
    officialUrl: scholarship.official_url,
    notes: scholarship.notes,
    courses: scholarship.courses.map((course) => ({
      courseId: course.course_id, name: course.name, level: course.level,
    })),
    saved: savedIds.includes(scholarship.scholarship_id),
  };
}

export async function scholarshipOptions() {
  return catalog.scholarshipOptions();
}

export async function savedScholarships(userId) {
  const rows = await catalog.savedScholarships(userId);
  return {
    items: rows.map((row) => ({
      scholarshipId: row.scholarship_id,
      name: row.name,
      provider: row.provider,
      category: row.category,
      educationLevel: row.education_level,
      amount: row.amount !== null ? Number(row.amount) : null,
      isVerified: Boolean(row.is_verified),
      officialUrl: row.official_url,
      savedAt: row.saved_at,
      saved: true,
    })),
    total: rows.length,
  };
}

export async function saveScholarship(userId, scholarshipId) {
  const ok = await catalog.saveScholarship(userId, scholarshipId);
  if (!ok) throw notFound('Scholarship not found.');
  return { saved: true, scholarshipId };
}

export async function unsaveScholarship(userId, scholarshipId) {
  await catalog.unsaveScholarship(userId, scholarshipId);
  return { saved: false, scholarshipId };
}

export async function courses() {
  return catalog.listCourses();
}
