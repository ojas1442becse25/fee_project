import * as assessmentService from '../services/assessmentService.js';
import { readNumber } from '../utils/validation.js';

export async function preview(req, res) {
  const limit = readNumber(req.body.limit, {
    field: 'limit', min: 1, max: 30, required: false, defaultValue: 12,
  });
  res.json(await assessmentService.previewResults(req.body, limit));
}

export async function latest(req, res) {
  res.json(await assessmentService.latestAssessment(req.user.id));
}
