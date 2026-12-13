import * as roadmapService from '../services/roadmapService.js';
import { readBoolean, readNumber } from '../utils/validation.js';

export async function detail(req, res) {
  res.json(await roadmapService.getRoadmap(req.params.slug, req.user?.id ?? 0));
}

export async function toggle(req, res) {
  const stepId = readNumber(req.params.stepId, { field: 'Step id', min: 1, integer: true });
  const completed = readBoolean(req.body.completed, true);
  res.json(await roadmapService.toggleStep(req.user.id, stepId, completed));
}

export async function progress(req, res) {
  const items = await roadmapService.progress(req.user.id);
  res.json({ items, total: items.length });
}

export async function reset(req, res) {
  res.json(await roadmapService.reset(req.user.id, req.params.slug));
}
