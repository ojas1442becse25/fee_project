import * as careerService from '../services/careerService.js';
import { profileForScoring } from '../services/profileService.js';
import { badRequest, notFound } from '../utils/http.js';
import { pagination, readNumber, readSlugList, readString, readStringArray } from '../utils/validation.js';

export async function list(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 12, maxLimit: 60 });
  const maxMarks = req.query.maxMarks === undefined || req.query.maxMarks === ''
    ? null
    : readNumber(req.query.maxMarks, { field: 'maxMarks', min: 0, max: 100 });
  const data = await careerService.list({
    q: readString(req.query.q, { field: 'q', max: 80, required: false }),
    category: readString(req.query.category, { field: 'category', max: 60, required: false }),
    stream: readString(req.query.stream, { field: 'stream', max: 20, required: false }),
    growth: readString(req.query.growth, { field: 'growth', max: 20, required: false }),
    sort: readString(req.query.sort, { field: 'sort', max: 20, required: false }) || 'title',
    maxMarks,
    page, limit, offset,
  });
  res.json(data);
}

export async function detail(req, res) {
  const career = await careerService.detail(req.params.slug, req.user?.id ?? 0);
  if (!career) throw notFound('Career not found.');
  res.json(career);
}

export async function compare(req, res) {
  const slugs = readSlugList(req.query.slugs, { max: 3 });
  const profile = req.user ? await profileForScoring(req.user.id) : null;
  res.json(await careerService.compare(slugs, profile));
}

export async function backup(req, res) {
  const limit = readNumber(req.query.limit, {
    field: 'limit', min: 1, max: 6, required: false, defaultValue: 6,
  });
  const profile = req.user ? await profileForScoring(req.user.id) : null;
  const data = await careerService.backup(req.params.slug, profile, limit);
  if (!data) throw notFound('Career not found.');
  res.json(data);
}

export async function switching(req, res) {
  const targetSlug = readString(req.body.targetSlug, { field: 'Target career', max: 100 });
  const currentSlug = readString(req.body.currentSlug, { field: 'Current career', max: 100, required: false });
  const currentSkills = readStringArray(req.body.currentSkills, { field: 'Current skills', max: 20 });
  if (!currentSlug && !currentSkills.length) {
    throw badRequest('Select a current career or at least one skill.', { field: 'currentSlug' });
  }
  const profile = req.user ? await profileForScoring(req.user.id) : null;
  const data = await careerService.switching({ currentSlug, currentSkills, targetSlug }, profile);
  if (!data) throw notFound('One of the selected careers was not found.');
  res.json(data);
}

export async function featured(req, res) {
  const limit = readNumber(req.query.limit, {
    field: 'limit', min: 1, max: 24, required: false, defaultValue: 9,
  });
  res.json({ items: await careerService.featured(limit) });
}

export async function stats(_req, res) {
  res.json(await careerService.stats());
}

export async function meta(_req, res) {
  res.json(await careerService.meta());
}
