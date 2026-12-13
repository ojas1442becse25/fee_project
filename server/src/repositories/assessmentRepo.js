import { query } from '../config/db.js';

export async function insertAssessment(connection, userId, snapshot, source = 'assessment') {
  const [result] = await connection.execute(
    `INSERT INTO assessments (user_id, engine_version, source, profile_snapshot)
     VALUES (?, 'rule-v2', ?, ?)`,
    [userId, source, JSON.stringify(snapshot)]
  );
  return result.insertId;
}

export async function insertAnswers(connection, assessmentId, answers) {
  const rows = [];
  for (const [key, values] of Object.entries(answers)) {
    for (const value of values) {
      if (value === '' || value === null || value === undefined) continue;
      rows.push([assessmentId, key, String(value)]);
    }
  }
  if (!rows.length) return;
  const placeholders = rows.map(() => '(?, ?, ?)').join(', ');
  await connection.execute(
    `INSERT INTO assessment_answers (assessment_id, question_key, answer_value) VALUES ${placeholders}`,
    rows.flat()
  );
}

export async function insertRecommendations(connection, assessmentId, results) {
  if (!results.length) return;
  const placeholders = results.map(() => '(?, ?, ?, ?, ?, ?, ?, ?, ?, ?)').join(', ');
  const params = results.flatMap((career, index) => [
    assessmentId,
    career.careerId,
    index + 1,
    career.matchScore,
    career.matchDetails.stream,
    career.matchDetails.interests,
    career.matchDetails.skills,
    career.matchDetails.goal,
    career.matchDetails.marks,
    (career.personalReason || career.matchReasons.join(' ')).slice(0, 500),
  ]);
  await connection.execute(
    `INSERT INTO recommendations
      (assessment_id, career_id, rank_no, match_score, factor_stream,
       factor_interests, factor_skills, factor_goal, factor_marks, explanation)
     VALUES ${placeholders}`,
    params
  );
}

export async function getAssessment(assessmentId) {
  const rows = await query('SELECT * FROM assessments WHERE assessment_id = ?', [assessmentId]);
  return rows[0] ?? null;
}

export async function latestAssessmentId(userId) {
  const rows = await query(
    'SELECT MAX(assessment_id) AS id FROM assessments WHERE user_id = ?', [userId]
  );
  return rows[0]?.id ?? null;
}

export async function recommendationRows(assessmentId) {
  return query(
    `SELECT r.rank_no, r.match_score, r.factor_stream, r.factor_interests,
            r.factor_skills, r.factor_goal, r.factor_marks, r.explanation,
            c.slug
       FROM recommendations r
       JOIN careers c ON c.career_id = r.career_id
      WHERE r.assessment_id = ?
      ORDER BY r.rank_no`,
    [assessmentId]
  );
}

export async function history(userId) {
  return query(
    `SELECT assessment_id, submitted_at, engine_version, source, recommendation_count,
            average_score, best_score, top_career
       FROM v_assessment_history
      WHERE user_id = ?
      ORDER BY submitted_at DESC`,
    [userId]
  );
}

export async function answers(assessmentId) {
  return query(
    'SELECT question_key, answer_value FROM assessment_answers WHERE assessment_id = ? ORDER BY answer_id',
    [assessmentId]
  );
}
