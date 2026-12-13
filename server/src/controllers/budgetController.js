import * as budgetService from '../services/budgetService.js';
import { readNumber } from '../utils/validation.js';

export async function list(req, res) {
  res.json(await budgetService.list(req.user.id));
}

export async function detail(req, res) {
  const id = readNumber(req.params.id, { field: 'Plan id', min: 1, integer: true });
  res.json(await budgetService.detail(req.user.id, id));
}

export async function create(req, res) {
  res.status(201).json(await budgetService.create(req.user.id, req.body));
}

export async function update(req, res) {
  const id = readNumber(req.params.id, { field: 'Plan id', min: 1, integer: true });
  res.json(await budgetService.update(req.user.id, id, req.body));
}

export async function remove(req, res) {
  const id = readNumber(req.params.id, { field: 'Plan id', min: 1, integer: true });
  res.json(await budgetService.remove(req.user.id, id));
}

export async function preview(req, res) {
  res.json(await budgetService.preview(req.body));
}
