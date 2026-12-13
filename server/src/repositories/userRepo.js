import { query } from '../config/db.js';
import { mapUser } from '../middleware/auth.js';

export async function findByEmail(email) {
  const rows = await query(
    `SELECT u.user_id, u.full_name, u.email, u.password_hash, u.role_id, r.role_name, u.is_active
       FROM users u JOIN roles r ON r.role_id = u.role_id
      WHERE u.email = ?`,
    [email]
  );
  return rows[0] ?? null;
}

export async function findById(id) {
  const rows = await query(
    `SELECT u.user_id, u.full_name, u.email, u.role_id, r.role_name, u.is_active
       FROM users u JOIN roles r ON r.role_id = u.role_id
      WHERE u.user_id = ?`,
    [id]
  );
  return rows[0] ?? null;
}

export async function createUser({ name, email, passwordHash, roleId = 1 }) {
  const result = await query(
    'INSERT INTO users (full_name, email, password_hash, role_id) VALUES (?, ?, ?, ?)',
    [name, email, passwordHash, roleId]
  );
  const user = await findById(result.insertId);
  return mapUser(user);
}

export async function emailExists(email, excludeUserId = 0) {
  const rows = await query(
    'SELECT user_id FROM users WHERE email = ? AND user_id <> ?',
    [email, excludeUserId]
  );
  return rows.length > 0;
}

export async function updateIdentity(userId, { name, email }) {
  if (email) {
    await query('UPDATE users SET full_name = ?, email = ? WHERE user_id = ?', [name, email, userId]);
  } else {
    await query('UPDATE users SET full_name = ? WHERE user_id = ?', [name, userId]);
  }
}

export async function getProfileRow(userId) {
  const rows = await query(
    `SELECT u.user_id, u.full_name, u.email, u.role_id, r.role_name,
            p.education_level, p.stream, p.marks, p.career_goal, p.entrance_exam
       FROM users u
       JOIN roles r ON r.role_id = u.role_id
       LEFT JOIN user_profiles p ON p.user_id = u.user_id
      WHERE u.user_id = ?`,
    [userId]
  );
  return rows[0] ?? null;
}

export async function getProfileLists(userId) {
  const [interests, strengths, preferences] = await Promise.all([
    query(
      `SELECT i.name FROM user_interests ui JOIN interests i ON i.interest_id = ui.interest_id
        WHERE ui.user_id = ? ORDER BY i.name`,
      [userId]
    ),
    query(
      `SELECT s.name FROM user_strengths us JOIN strengths s ON s.strength_id = us.strength_id
        WHERE us.user_id = ? ORDER BY s.name`,
      [userId]
    ),
    query(
      'SELECT pref_type, pref_value FROM profile_preferences WHERE user_id = ? ORDER BY pref_value',
      [userId]
    ),
  ]);
  return {
    interests: interests.map((row) => row.name),
    skills: strengths.map((row) => row.name),
    priorities: preferences.filter((row) => row.pref_type === 'priority').map((row) => row.pref_value),
    workPreferences: preferences.filter((row) => row.pref_type === 'work_preference').map((row) => row.pref_value),
  };
}

export async function replaceProfileLists(connection, userId, lists) {
  await connection.execute('DELETE FROM user_interests WHERE user_id = ?', [userId]);
  await connection.execute('DELETE FROM user_strengths WHERE user_id = ?', [userId]);
  await connection.execute('DELETE FROM profile_preferences WHERE user_id = ?', [userId]);

  const interestRows = await connection.query('SELECT interest_id, name FROM interests');
  const strengthRows = await connection.query('SELECT strength_id, name FROM strengths');
  const interestMap = new Map(interestRows[0].map((row) => [row.name, row.interest_id]));
  const strengthMap = new Map(strengthRows[0].map((row) => [row.name, row.strength_id]));

  for (const name of lists.interests) {
    const id = interestMap.get(name);
    if (id) await connection.execute(
      'INSERT INTO user_interests (user_id, interest_id) VALUES (?, ?)', [userId, id]
    );
  }
  for (const name of lists.skills) {
    const id = strengthMap.get(name);
    if (id) await connection.execute(
      'INSERT INTO user_strengths (user_id, strength_id) VALUES (?, ?)', [userId, id]
    );
  }
  for (const value of lists.priorities) {
    await connection.execute(
      `INSERT INTO profile_preferences (user_id, pref_type, pref_value) VALUES (?, 'priority', ?)`,
      [userId, value]
    );
  }
  for (const value of lists.workPreferences) {
    await connection.execute(
      `INSERT INTO profile_preferences (user_id, pref_type, pref_value) VALUES (?, 'work_preference', ?)`,
      [userId, value]
    );
  }
}

export async function upsertProfile(connection, userId, profile) {
  await connection.execute(
    `INSERT INTO user_profiles (user_id, education_level, stream, marks, career_goal, entrance_exam)
     VALUES (?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE
       education_level = VALUES(education_level),
       stream = VALUES(stream),
       marks = VALUES(marks),
       career_goal = VALUES(career_goal),
       entrance_exam = VALUES(entrance_exam)`,
    [userId, profile.education, profile.stream, profile.marks, profile.careerGoal, profile.entranceExam]
  );
}
