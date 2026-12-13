import * as savedCareerService from '../services/savedCareerService.js';
import { readString } from '../utils/validation.js';

export async function list(req, res) {
  res.json(await savedCareerService.list(req.user.id));
}

export async function count(req, res) {
  res.json(await savedCareerService.count(req.user.id));
}

export async function add(req, res) {
  const slug = readString(req.body.slug, { field: 'Career', max: 100 });
  const reason = req.body.personalReason
    ? readString(req.body.personalReason, { field: 'Reason', max: 255, required: false })
    : null;
  res.status(201).json(await savedCareerService.add(req.user.id, slug, reason));
}

export async function remove(req, res) {
  res.json(await savedCareerService.remove(req.user.id, req.params.slug));
}

export async function clear(req, res) {
  res.json(await savedCareerService.clear(req.user.id));
}
