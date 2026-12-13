import * as budgets from '../repositories/budgetRepo.js';
import { badRequest, notFound } from '../utils/http.js';
import { readBoolean, readEnum, readNumber, readString } from '../utils/validation.js';

const ITEM_TYPES = ['tuition', 'hostel', 'travel', 'books', 'living', 'other', 'scholarship'];
const FREQUENCIES = ['annual', 'monthly', 'one_time'];

function validateItems(rawItems) {
  if (!Array.isArray(rawItems) || !rawItems.length) {
    throw badRequest('Add at least one budget item.', { field: 'items' });
  }
  if (rawItems.length > 20) throw badRequest('A plan can contain at most 20 items.', { field: 'items' });
  return rawItems.map((item, index) => ({
    itemType: readEnum(item.itemType ?? item.item_type, ITEM_TYPES, `Item ${index + 1} type`),
    amount: readNumber(item.amount, { field: `Item ${index + 1} amount`, min: 0, max: 100000000 }),
    frequency: readEnum(item.frequency, FREQUENCIES, `Item ${index + 1} frequency`, {
      required: false, defaultValue: 'annual',
    }),
    note: item.note ? readString(item.note, { field: `Item ${index + 1} note`, max: 200, required: false }) : null,
  }));
}

function validatePlan(payload) {
  return {
    planName: readString(payload.planName, { field: 'Plan name', min: 2, max: 120 }),
    courseName: payload.courseName
      ? readString(payload.courseName, { field: 'Course name', max: 120, required: false })
      : null,
    durationYears: readNumber(payload.durationYears, { field: 'Course duration', min: 0.5, max: 10 }),
    items: validateItems(payload.items),
  };
}

export async function list(userId) {
  const plans = await budgets.listPlans(userId);
  return { items: plans, total: plans.length };
}

export async function detail(userId, planId) {
  const plan = await budgets.getPlan(userId, planId);
  if (!plan) throw notFound('Budget plan not found.');
  return plan;
}

export async function create(userId, payload) {
  return budgets.createPlan(userId, validatePlan(payload));
}

export async function update(userId, planId, payload) {
  const plan = await budgets.updatePlan(userId, planId, validatePlan(payload));
  if (!plan) throw notFound('Budget plan not found.');
  return plan;
}

export async function remove(userId, planId) {
  const removed = await budgets.deletePlan(userId, planId);
  if (!removed) throw notFound('Budget plan not found.');
  return { deleted: true };
}

// Preview can be used by guests before they create an account.
export async function preview(payload) {
  const durationYears = readNumber(payload.durationYears, { field: 'Course duration', min: 0.5, max: 10 });
  const items = validateItems(payload.items);
  return budgets.previewBudget({ durationYears, items });
}

export function normalizePreviewItem(item) {
  return {
    itemType: readEnum(item.itemType, ITEM_TYPES, 'Item type'),
    amount: readNumber(item.amount, { field: 'Amount', min: 0, max: 100000000 }),
    frequency: readEnum(item.frequency, FREQUENCIES, 'Frequency', { required: false, defaultValue: 'annual' }),
    oneTime: readBoolean(item.oneTime, false),
  };
}
