import * as catalogService from '../services/catalogService.js';
import { pagination, readNumber, readString } from '../utils/validation.js';

export async function list(req, res) {
  const { page, limit, offset } = pagination(req.query, { defaultLimit: 12, maxLimit: 60 });
  const minFee = req.query.minFee ? readNumber(req.query.minFee, { field: 'minFee', min: 0 }) : null;
  const maxFee = req.query.maxFee ? readNumber(req.query.maxFee, { field: 'maxFee', min: 0 }) : null;
  res.json(await catalogService.colleges({
    q: readString(req.query.q, { field: 'q', max: 80, required: false }),
    state: readString(req.query.state, { field: 'state', max: 60, required: false }),
    city: readString(req.query.city, { field: 'city', max: 60, required: false }),
    type: readString(req.query.type, { field: 'type', max: 30, required: false }),
    course: readString(req.query.course, { field: 'course', max: 120, required: false }),
    minFee, maxFee, page, limit, offset,
  }));
}

export async function detail(req, res) {
  const id = readNumber(req.params.id, { field: 'College id', min: 1, integer: true });
  res.json(await catalogService.collegeDetail(id));
}

export async function options(_req, res) {
  res.json(await catalogService.collegeOptions());
}
