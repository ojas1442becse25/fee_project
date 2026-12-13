import * as catalogService from '../services/catalogService.js';
import { pagination, readNumber, readString } from '../utils/validation.js';

export async function list(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 20, maxLimit: 100 });
  res.json(await catalogService.exams({
    q: readString(req.query.q, { field: 'q', max: 80, required: false }),
    career: readString(req.query.career, { field: 'career', max: 100, required: false }),
    page, limit, offset,
  }));
}

export async function detail(req, res) {
  const id = readNumber(req.params.id, { field: 'Exam id', min: 1, integer: true });
  res.json(await catalogService.examDetail(id));
}
