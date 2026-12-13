import * as roadmaps from '../repositories/roadmapRepo.js';
import { notFound } from '../utils/http.js';

export async function getRoadmap(slug, userId = 0) {
  const data = await roadmaps.roadmapForCareer(slug, userId);
  if (!data) throw notFound('Career not found.');
  return data;
}

export async function toggleStep(userId, stepId, completed) {
  const result = await roadmaps.setStepCompleted(userId, stepId, completed);
  if (!result) throw notFound('Roadmap step not found.');
  return result;
}

export async function progress(userId) {
  const rows = await roadmaps.startedRoadmaps(userId);
  return rows.map((row) => ({
    careerSlug: row.career_slug,
    careerTitle: row.career_title,
    totalSteps: Number(row.total_steps),
    completedSteps: Number(row.completed_steps),
    completionPct: Number(row.completion_pct),
    lastCompletedAt: row.last_completed_at,
  }));
}

export async function reset(userId, slug) {
  const result = await roadmaps.resetRoadmap(userId, slug);
  if (!result) throw notFound('Roadmap not found.');
  return result;
}
