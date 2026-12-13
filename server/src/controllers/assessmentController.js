import * as assessmentService from '../services/assessmentService.js';
import { readNumber } from '../utils/validation.js';

export async function create(req, res) {
  const data = await assessmentService.createAssessment(req.user.id, req.body);
  res.status(201).json(data);
}

export async function history(req, res) {
  const rows = await assessmentService.assessmentHistory(req.user.id);
  res.json({
    items: rows.map((row) => ({
      assessmentId: row.assessment_id,
      submittedAt: row.submitted_at,
      engineVersion: row.engine_version,
      source: row.source,
      recommendationCount: Number(row.recommendation_count),
      averageScore: row.average_score !== null ? Number(row.average_score) : null,
      bestScore: row.best_score !== null ? Number(row.best_score) : null,
      topCareer: row.top_career,
    })),
    total: rows.length,
  });
}

export async function detail(req, res) {
  const id = readNumber(req.params.id, { field: 'Assessment id', min: 1, integer: true });
  res.json(await assessmentService.getStoredAssessment(req.user.id, id));
}

export async function answers(req, res) {
  const id = readNumber(req.params.id, { field: 'Assessment id', min: 1, integer: true });
  res.json({ items: await assessmentService.assessmentAnswers(req.user.id, id) });
}
