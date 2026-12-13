import * as savedRepo from '../repositories/savedCareerRepo.js';
import { notFound } from '../utils/http.js';

const splitList = (value) => (typeof value === 'string' && value ? value.split(', ').filter(Boolean) : []);

export function mapSaved(row) {
  return {
    id: row.slug,
    slug: row.slug,
    careerId: row.career_id,
    title: row.title,
    category: row.category,
    description: row.description,
    salary: `₹${Number(row.salary_min)}L – ₹${Number(row.salary_max)}L`,
    salaryMin: Number(row.salary_min),
    salaryMax: Number(row.salary_max),
    growth: row.growth,
    difficulty: row.difficulty,
    minimumMarks: Number(row.minimum_marks),
    requiredSkills: splitList(row.core_skills),
    stepCount: Number(row.step_count ?? 0),
    matchScore: row.latest_score !== null ? Number(row.latest_score) : null,
    personalReason: row.personal_reason,
    savedAt: row.created_at,
  };
}

export async function list(userId) {
  const rows = await savedRepo.list(userId);
  return { items: rows.map(mapSaved), total: rows.length };
}

export async function add(userId, slug, personalReason) {
  const careerId = await savedRepo.add(userId, slug, personalReason);
  if (!careerId) throw notFound('Career not found.');
  return { saved: true, slug };
}

export async function remove(userId, slug) {
  const removed = await savedRepo.remove(userId, slug);
  if (!removed) throw notFound('Career not found.');
  return { saved: false, slug };
}

export async function count(userId) {
  return { total: await savedRepo.count(userId) };
}

export async function clear(userId) {
  return { cleared: await savedRepo.clear(userId) };
}
