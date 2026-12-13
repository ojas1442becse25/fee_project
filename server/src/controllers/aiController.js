import * as aiService from '../services/aiCounsellorService.js';
import { badRequest } from '../utils/http.js';
import { readNumber, readSlugList, readString, readStringArray, SLUG_RE } from '../utils/validation.js';

export function status(_req, res) {
  res.json(aiService.aiCounsellorStatus());
}

export async function listConversations(req, res) {
  const items = await aiService.listConversations(req.user.id);
  res.json({ items });
}

export async function createConversation(req, res) {
  const title = readString(req.body?.title, { field: 'Title', max: 160, required: false }) || 'New Career Consultation';
  const careerSlug = readString(req.body?.careerSlug, { field: 'Career slug', max: 100, required: false });
  if (careerSlug && !SLUG_RE.test(careerSlug)) {
    throw badRequest('Invalid career slug.', { field: 'careerSlug' });
  }
  const conversation = await aiService.createConversation(req.user.id, { title, careerSlug: careerSlug || null });
  res.status(201).json({ conversation });
}

export async function getConversation(req, res) {
  const id = readNumber(req.params.id, { field: 'Conversation ID', min: 1, integer: true });
  const data = await aiService.getConversation(req.user.id, id);
  res.json(data);
}

export async function deleteConversation(req, res) {
  const id = readNumber(req.params.id, { field: 'Conversation ID', min: 1, integer: true });
  res.json(await aiService.deleteConversation(req.user.id, id));
}

export async function sendMessage(req, res) {
  const id = readNumber(req.params.id, { field: 'Conversation ID', min: 1, integer: true });
  const message = readString(req.body?.message, { field: 'Message', min: 2, max: 2000 });
  const careerSlug = readString(req.body?.careerSlug, { field: 'Career slug', max: 100, required: false });
  if (careerSlug && !SLUG_RE.test(careerSlug)) {
    throw badRequest('Invalid career slug.', { field: 'careerSlug' });
  }
  const result = await aiService.sendChatMessage(req.user.id, id, { message, careerSlug: careerSlug || null });
  res.json(result);
}

export async function recommendationInsights(req, res) {
  const assessmentId = req.body?.assessmentId
    ? readNumber(req.body.assessmentId, { field: 'Assessment ID', min: 1, integer: true })
    : null;
  const careerSlugs = Array.isArray(req.body?.careerSlugs)
    ? readSlugList(req.body.careerSlugs, { field: 'careerSlugs', max: 6 })
    : [];
  const profile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : null;

  const data = await aiService.generateRecommendationInsights(req.user?.id ?? 0, {
    assessmentId,
    careerSlugs,
    profile,
  });
  res.json(data);
}

export async function explainMatch(req, res) {
  const careerSlug = readString(req.body?.careerSlug, { field: 'Career slug', min: 2, max: 100 });
  if (!SLUG_RE.test(careerSlug)) throw badRequest('Invalid career slug.', { field: 'careerSlug' });
  const profile = req.body?.profile && typeof req.body.profile === 'object' ? req.body.profile : null;

  res.json(await aiService.explainMatch(req.user?.id ?? 0, { careerSlug, profile }));
}

export async function generateRoadmap(req, res) {
  const careerSlug = readString(req.body?.careerSlug, { field: 'Career slug', min: 2, max: 100 });
  if (!SLUG_RE.test(careerSlug)) throw badRequest('Invalid career slug.', { field: 'careerSlug' });

  const weeklyHours = req.body?.weeklyHours !== undefined && req.body?.weeklyHours !== '' && req.body?.weeklyHours !== null
    ? readNumber(req.body.weeklyHours, { field: 'Weekly hours', min: 1, max: 80, integer: true })
    : null;
  const targetTimeline = readString(req.body?.targetTimeline, { field: 'Target timeline', max: 80, required: false }) || null;
  const goalNote = readString(req.body?.goalNote, { field: 'Career goal note', max: 300, required: false }) || null;
  const currentSkills = readStringArray(req.body?.currentSkills, { field: 'Current skills', max: 20 });

  res.json(await aiService.generatePersonalizedRoadmap(req.user?.id ?? 0, {
    careerSlug,
    weeklyHours,
    targetTimeline,
    goalNote,
    currentSkills,
  }));
}

export async function listSavedRoadmaps(req, res) {
  const items = await aiService.listSavedRoadmaps(req.user.id);
  res.json({ items });
}

export async function saveRoadmap(req, res) {
  const careerSlug = readString(req.body?.careerSlug, { field: 'Career slug', min: 2, max: 100 });
  if (!SLUG_RE.test(careerSlug)) throw badRequest('Invalid career slug.', { field: 'careerSlug' });
  const title = readString(req.body?.title, { field: 'Roadmap title', min: 3, max: 160 });
  const summary = readString(req.body?.summary, { field: 'Summary', min: 2, max: 600 });
  const weeklyHours = req.body?.weeklyHours !== undefined && req.body?.weeklyHours !== '' && req.body?.weeklyHours !== null
    ? readNumber(req.body.weeklyHours, { field: 'Weekly hours', min: 1, max: 80, integer: true })
    : null;
  const targetTimeline = readString(req.body?.targetTimeline, { field: 'Target timeline', max: 80, required: false }) || null;
  const modelUsed = readString(req.body?.modelUsed, { field: 'Model', max: 80, required: false }) || null;
  const steps = Array.isArray(req.body?.steps) ? req.body.steps : null;
  if (!steps || steps.length < 1) throw badRequest('At least one roadmap step is required.', { field: 'steps' });

  const saved = await aiService.saveGeneratedRoadmap(req.user.id, {
    careerSlug, title, summary, weeklyHours, targetTimeline, modelUsed, steps,
  });
  res.status(201).json({ roadmap: saved });
}

export async function deleteSavedRoadmap(req, res) {
  const id = readNumber(req.params.id, { field: 'Roadmap ID', min: 1, integer: true });
  res.json(await aiService.deleteSavedRoadmap(req.user.id, id));
}

export async function switchGuidance(req, res) {
  const targetSlug = readString(req.body?.targetSlug, { field: 'Target career', max: 100 });
  const currentSlug = readString(req.body?.currentSlug, { field: 'Current career', max: 100, required: false });
  const currentSkills = readStringArray(req.body?.currentSkills, { field: 'Current skills', max: 20 });
  if (!currentSlug && !currentSkills.length) {
    throw badRequest('Select a current career or at least one skill.', { field: 'currentSlug' });
  }
  res.json(await aiService.generateSwitchGuidance(req.user?.id ?? 0, {
    currentSlug, currentSkills, targetSlug,
  }));
}

export async function compareSummary(req, res) {
  const slugs = readSlugList(req.body?.slugs, { field: 'slugs', max: 3 });
  if (slugs.length < 2) throw badRequest('Select at least two careers to summarize.', { field: 'slugs' });
  res.json(await aiService.generateComparisonSummary(req.user?.id ?? 0, slugs));
}
