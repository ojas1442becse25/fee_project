import { query, withTransaction } from '../config/db.js';

export async function roadmapForCareer(slug, userId = 0) {
  const careerRows = await query(
    'SELECT career_id, slug, title FROM careers WHERE slug = ?', [slug]
  );
  const career = careerRows[0];
  if (!career) return null;

  const roadmapRows = await query(
    'SELECT roadmap_id, title, description FROM roadmaps WHERE career_id = ?', [career.career_id]
  );
  const roadmap = roadmapRows[0];
  if (!roadmap) {
    return { career, roadmap: null, steps: [], completed: 0, total: 0, completionPct: 0 };
  }

  const steps = await query(
    `SELECT rs.step_id, rs.step_no, rs.title, rs.description, rs.resource, rs.activity,
            rs.duration_weeks, (up.step_id IS NOT NULL) AS completed
       FROM roadmap_steps rs
       LEFT JOIN user_roadmap_progress up
         ON up.step_id = rs.step_id AND up.user_id = ?
      WHERE rs.roadmap_id = ?
      ORDER BY rs.step_no`,
    [Number(userId), roadmap.roadmap_id]
  );

  const total = steps.length;
  const completed = steps.filter((step) => Number(step.completed) === 1).length;
  return {
    career,
    roadmap,
    steps: steps.map((step) => ({
      id: step.step_id,
      stepNo: step.step_no,
      title: step.title,
      description: step.description,
      resource: step.resource,
      activity: step.activity,
      durationWeeks: step.duration_weeks,
      completed: Number(step.completed) === 1,
    })),
    completed,
    total,
    completionPct: total ? Math.round((completed / total) * 10000) / 100 : 0,
  };
}

export async function startedRoadmaps(userId) {
  return query(
    `SELECT career_slug, career_title, total_steps, completed_steps, completion_pct, last_completed_at
       FROM v_user_roadmap_progress
      WHERE user_id = ? AND completed_steps > 0
      ORDER BY completion_pct DESC, career_title`,
    [userId]
  );
}

export async function stepExists(stepId) {
  const rows = await query(
    `SELECT rs.step_id, rs.roadmap_id, rm.career_id
       FROM roadmap_steps rs JOIN roadmaps rm ON rm.roadmap_id = rs.roadmap_id
      WHERE rs.step_id = ?`,
    [stepId]
  );
  return rows[0] ?? null;
}

export async function setStepCompleted(userId, stepId, completed) {
  const step = await stepExists(stepId);
  if (!step) return null;

  await withTransaction(async (connection) => {
    if (completed) {
      await connection.execute(
        `INSERT INTO user_roadmap_progress (user_id, step_id) VALUES (?, ?)
         ON DUPLICATE KEY UPDATE completed_at = CURRENT_TIMESTAMP`,
        [userId, stepId]
      );
    } else {
      await connection.execute(
        'DELETE FROM user_roadmap_progress WHERE user_id = ? AND step_id = ?',
        [userId, stepId]
      );
    }
  });

  const rows = await query(
    `SELECT completed_steps, total_steps, completion_pct
       FROM v_user_roadmap_progress
      WHERE user_id = ? AND career_id = ?`,
    [userId, step.career_id]
  );
  return {
    stepId,
    completed,
    completedSteps: Number(rows[0]?.completed_steps ?? 0),
    totalSteps: Number(rows[0]?.total_steps ?? 0),
    completionPct: Number(rows[0]?.completion_pct ?? 0),
  };
}

export async function resetRoadmap(userId, careerSlug) {
  const rows = await query(
    `SELECT rs.step_id FROM roadmap_steps rs
       JOIN roadmaps rm ON rm.roadmap_id = rs.roadmap_id
       JOIN careers c ON c.career_id = rm.career_id
      WHERE c.slug = ?`,
    [careerSlug]
  );
  if (!rows.length) return null;
  const ids = rows.map((row) => row.step_id);
  const placeholders = ids.map(() => '?').join(',');
  await query(
    `DELETE FROM user_roadmap_progress WHERE user_id = ? AND step_id IN (${placeholders})`,
    [userId, ...ids]
  );
  return { cleared: ids.length };
}
