import { query, withTransaction } from '../config/db.js';

const RECURRING = new Set(['annual', 'monthly']);

export function normalizeItems(items = []) {
  return items.map((item) => ({
    itemType: item.itemType ?? item.item_type,
    amount: Number(item.amount),
    frequency: item.frequency ?? 'annual',
    note: item.note ? String(item.note).trim().slice(0, 200) : null,
  }));
}

export function summarizeItems(items, durationYears) {
  const years = Number(durationYears) || 0;
  let annualCost = 0;
  let oneTimeCost = 0;
  let annualAssistance = 0;
  let oneTimeAssistance = 0;

  for (const item of items) {
    const yearly = item.frequency === 'monthly' ? item.amount * 12 : item.amount;
    const isAssistance = item.itemType === 'scholarship';
    if (item.frequency === 'one_time') {
      if (isAssistance) oneTimeAssistance += item.amount;
      else oneTimeCost += item.amount;
    } else if (isAssistance) {
      annualAssistance += yearly;
    } else {
      annualCost += yearly;
    }
  }

  const totalCost = annualCost * years + oneTimeCost;
  const totalAssistance = annualAssistance * years + oneTimeAssistance;
  return {
    durationYears: years,
    annualCost,
    oneTimeCost,
    annualAssistance,
    oneTimeAssistance,
    totalCourseCost: totalCost,
    totalAssistance,
    remainingExpense: Math.max(0, totalCost - totalAssistance),
  };
}

export async function previewBudget({ durationYears, items }) {
  const summary = summarizeItems(items, durationYears);
  // Exercise the stored function so the preview matches saved-plan maths.
  const rows = await query(
    'SELECT fn_remaining_budget(?, ?) AS remaining', [summary.totalCourseCost, summary.totalAssistance]
  );
  return { ...summary, remainingExpense: Number(rows[0]?.remaining ?? summary.remainingExpense) };
}

export async function listPlans(userId) {
  const plans = await query(
    `SELECT plan_id, user_id, plan_name, course_name, duration_years,
            annual_cost, one_time_cost, annual_assistance, one_time_assistance,
            total_course_cost, total_assistance, remaining_expense
       FROM v_budget_summary WHERE user_id = ? ORDER BY plan_id DESC`,
    [userId]
  );
  if (!plans.length) return [];
  const ids = plans.map((plan) => plan.plan_id);
  const placeholders = ids.map(() => '?').join(',');
  const items = await query(
    `SELECT item_id, plan_id, item_type, amount, frequency, note
       FROM budget_items WHERE plan_id IN (${placeholders}) ORDER BY item_id`,
    ids
  );
  const grouped = new Map();
  for (const item of items) {
    if (!grouped.has(item.plan_id)) grouped.set(item.plan_id, []);
    grouped.get(item.plan_id).push(item);
  }
  return plans.map((plan) => ({ ...plan, items: grouped.get(plan.plan_id) ?? [] }));
}

export async function getPlan(userId, planId) {
  const rows = await query(
    `SELECT * FROM v_budget_summary WHERE plan_id = ? AND user_id = ?`, [planId, userId]
  );
  if (!rows.length) return null;
  const items = await query(
    'SELECT item_id, item_type, amount, frequency, note FROM budget_items WHERE plan_id = ? ORDER BY item_id',
    [planId]
  );
  return { ...rows[0], items };
}

async function insertItems(connection, planId, items) {
  if (!items.length) return;
  const placeholders = items.map(() => '(?, ?, ?, ?, ?)').join(', ');
  await connection.execute(
    `INSERT INTO budget_items (plan_id, item_type, amount, frequency, note) VALUES ${placeholders}`,
    items.flatMap((item) => [planId, item.itemType, item.amount, item.frequency, item.note])
  );
}

export async function createPlan(userId, { planName, courseName, durationYears, items }) {
  const planId = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO budget_plans (user_id, plan_name, course_name, duration_years)
       VALUES (?, ?, ?, ?)`,
      [userId, planName, courseName, durationYears]
    );
    await insertItems(connection, result.insertId, items);
    return result.insertId;
  });
  return getPlan(userId, planId);
}

export async function updatePlan(userId, planId, { planName, courseName, durationYears, items }) {
  const existing = await query(
    'SELECT plan_id FROM budget_plans WHERE plan_id = ? AND user_id = ?', [planId, userId]
  );
  if (!existing.length) return null;

  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE budget_plans SET plan_name = ?, course_name = ?, duration_years = ?
        WHERE plan_id = ? AND user_id = ?`,
      [planName, courseName, durationYears, planId, userId]
    );
    await connection.execute('DELETE FROM budget_items WHERE plan_id = ?', [planId]);
    await insertItems(connection, planId, items);
  });
  return getPlan(userId, planId);
}

export async function deletePlan(userId, planId) {
  const result = await query(
    'DELETE FROM budget_plans WHERE plan_id = ? AND user_id = ?', [planId, userId]
  );
  return result.affectedRows > 0;
}
