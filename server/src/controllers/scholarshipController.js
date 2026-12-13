import * as catalogService from '../services/catalogService.js';
import { pagination, readNumber, readString } from '../utils/validation.js';

export async function list(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 12, maxLimit: 60 });
  const verifiedParam = String(req.query.verified ?? '').toLowerCase();
  const verified = verifiedParam === 'true' ? true : verifiedParam === 'false' ? false : null;
  const minAmount = req.query.minAmount !== undefined && req.query.minAmount !== ''
    ? readNumber(req.query.minAmount, { field: 'minAmount', min: 0 })
    : null;
  res.json(await catalogService.scholarships({
    q: readString(req.query.q, { field: 'q', max: 80, required: false }),
    level: readString(req.query.level, { field: 'level', max: 20, required: false }),
    stream: readString(req.query.stream, { field: 'stream', max: 20, required: false }),
    category: readString(req.query.category, { field: 'category', max: 30, required: false }),
    verified,
    minAmount,
    page, limit, offset,
  }, req.user?.id ?? 0));
}

export async function detail(req, res) {
  const id = readNumber(req.params.id, { field: 'Scholarship id', min: 1, integer: true });
  res.json(await catalogService.scholarshipDetail(id, req.user?.id ?? 0));
}

export async function options(_req, res) {
  res.json(await catalogService.scholarshipOptions());
}

export async function saved(req, res) {
  res.json(await catalogService.savedScholarships(req.user.id));
}

export async function save(req, res) {
  const id = readNumber(req.params.id, { field: 'Scholarship id', min: 1, integer: true });
  res.status(201).json(await catalogService.saveScholarship(req.user.id, id));
}

export async function unsave(req, res) {
  const id = readNumber(req.params.id, { field: 'Scholarship id', min: 1, integer: true });
  res.json(await catalogService.unsaveScholarship(req.user.id, id));
}
