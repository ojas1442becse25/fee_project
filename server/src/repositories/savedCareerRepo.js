import { query } from '../config/db.js';

export async function list(userId) {
  return query(
    `SELECT sc.career_id, c.slug, c.title, cc.name AS category, c.description,
            c.salary_min, c.salary_max, c.growth, c.difficulty, c.minimum_marks,
            sc.personal_reason, sc.created_at, vcd.core_skills, vcd.step_count,
            (SELECT r.match_score
               FROM recommendations r JOIN assessments a ON a.assessment_id = r.assessment_id
              WHERE a.user_id = sc.user_id AND r.career_id = sc.career_id
              ORDER BY a.submitted_at DESC LIMIT 1) AS latest_score
       FROM saved_careers sc
       JOIN careers c ON c.career_id = sc.career_id
       JOIN career_categories cc ON cc.category_id = c.category_id
       JOIN v_career_details vcd ON vcd.career_id = c.career_id
      WHERE sc.user_id = ?
      ORDER BY sc.created_at DESC`,
    [userId]
  );
}

export async function add(userId, slug, personalReason = null) {
  const rows = await query('SELECT career_id FROM careers WHERE slug = ?', [slug]);
  const career = rows[0];
  if (!career) return null;
  await query(
    `INSERT INTO saved_careers (user_id, career_id, personal_reason)
     VALUES (?, ?, ?)
     ON DUPLICATE KEY UPDATE personal_reason = VALUES(personal_reason)`,
    [userId, career.career_id, personalReason]
  );
  return career.career_id;
}

export async function remove(userId, slug) {
  const rows = await query('SELECT career_id FROM careers WHERE slug = ?', [slug]);
  const career = rows[0];
  if (!career) return false;
  await query(
    'DELETE FROM saved_careers WHERE user_id = ? AND career_id = ?',
    [userId, career.career_id]
  );
  return true;
}

export async function count(userId) {
  const rows = await query(
    'SELECT COUNT(*) AS total FROM saved_careers WHERE user_id = ?', [userId]
  );
  return Number(rows[0]?.total ?? 0);
}

export async function clear(userId) {
  const result = await query('DELETE FROM saved_careers WHERE user_id = ?', [userId]);
  return result.affectedRows;
}
