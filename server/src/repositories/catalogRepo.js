import { query } from '../config/db.js';
import { escapeLike } from '../utils/validation.js';

// ---------------------------------------------------------------------
// Colleges
// ---------------------------------------------------------------------
export async function listColleges({ q, state, city, type, course, minFee, maxFee, page, limit, offset }) {
  const clauses = [];
  const params = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    clauses.push('(col.name LIKE ? OR col.city LIKE ? OR col.state LIKE ?)');
    params.push(like, like, like);
  }
  if (state) { clauses.push('col.state = ?'); params.push(state); }
  if (city) { clauses.push('col.city = ?'); params.push(city); }
  if (type) { clauses.push('col.institution_type = ?'); params.push(type); }
  if (course) {
    clauses.push(`EXISTS (
      SELECT 1 FROM college_courses cc JOIN courses co ON co.course_id = cc.course_id
       WHERE cc.college_id = col.college_id AND co.name = ?)`);
    params.push(course);
  }
  if (minFee !== null && minFee !== undefined) {
    clauses.push('(col.fee_max IS NULL OR col.fee_max >= ?)');
    params.push(minFee);
  }
  if (maxFee !== null && maxFee !== undefined) {
    clauses.push('(col.fee_min IS NULL OR col.fee_min <= ?)');
    params.push(maxFee);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const rows = await query(
    `SELECT col.*,
            (SELECT GROUP_CONCAT(DISTINCT co.name ORDER BY co.name SEPARATOR ', ')
               FROM college_courses cc JOIN courses co ON co.course_id = cc.course_id
              WHERE cc.college_id = col.college_id) AS courses,
            (SELECT GROUP_CONCAT(DISTINCT e.name ORDER BY e.name SEPARATOR ', ')
               FROM college_course_exams cce JOIN entrance_exams e ON e.exam_id = cce.exam_id
              WHERE cce.college_id = col.college_id) AS exams,
            (SELECT MIN(cc.annual_fee) FROM college_courses cc WHERE cc.college_id = col.college_id) AS annual_fee_min
       FROM colleges col
       ${where}
      ORDER BY col.name
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM colleges col ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function collegeDetail(collegeId) {
  const rows = await query('SELECT * FROM colleges WHERE college_id = ?', [collegeId]);
  const college = rows[0];
  if (!college) return null;
  const courses = await query(
    `SELECT co.course_id, co.name, co.level, co.duration_years, cc.annual_fee, cc.seats,
            (SELECT GROUP_CONCAT(DISTINCT e.name ORDER BY e.name SEPARATOR ', ')
               FROM college_course_exams cce JOIN entrance_exams e ON e.exam_id = cce.exam_id
              WHERE cce.college_id = cc.college_id AND cce.course_id = cc.course_id) AS exams
       FROM college_courses cc JOIN courses co ON co.course_id = cc.course_id
      WHERE cc.college_id = ? ORDER BY co.name`,
    [collegeId]
  );
  const careers = await query(
    `SELECT DISTINCT c.slug, c.title
       FROM college_courses cc
       JOIN career_courses cco ON cco.course_id = cc.course_id
       JOIN careers c ON c.career_id = cco.career_id
      WHERE cc.college_id = ? ORDER BY c.title`,
    [collegeId]
  );
  return { ...college, courses, careers };
}

export async function collegeFilterOptions() {
  const [states, cities, types, courses] = await Promise.all([
    query('SELECT DISTINCT state FROM colleges ORDER BY state'),
    query('SELECT DISTINCT city FROM colleges ORDER BY city'),
    query("SELECT DISTINCT institution_type FROM colleges ORDER BY institution_type"),
    query(
      `SELECT DISTINCT co.name
         FROM college_courses cc
         JOIN courses co ON co.course_id = cc.course_id
        ORDER BY co.name`
    ),
  ]);
  return {
    states: states.map((row) => row.state),
    cities: cities.map((row) => row.city),
    types: types.map((row) => row.institution_type),
    courses: courses.map((row) => row.name),
  };
}

// ---------------------------------------------------------------------
// Entrance exams
// ---------------------------------------------------------------------
export async function listExams({ q, career, page, limit, offset }) {
  const clauses = [];
  const params = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    clauses.push('(e.name LIKE ? OR e.full_name LIKE ? OR e.description LIKE ?)');
    params.push(like, like, like);
  }
  if (career) {
    clauses.push(`EXISTS (
      SELECT 1 FROM career_exams ce JOIN careers c ON c.career_id = ce.career_id
       WHERE ce.exam_id = e.exam_id AND c.slug = ?)`);
    params.push(career);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const rows = await query(
    `SELECT e.*,
            (SELECT COUNT(*) FROM career_exams ce WHERE ce.exam_id = e.exam_id) AS career_count,
            (SELECT GROUP_CONCAT(DISTINCT c.title ORDER BY c.title SEPARATOR ', ')
               FROM career_exams ce JOIN careers c ON c.career_id = ce.career_id
              WHERE ce.exam_id = e.exam_id) AS careers
       FROM entrance_exams e
       ${where}
      ORDER BY e.name
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM entrance_exams e ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function examDetail(examId) {
  const rows = await query('SELECT * FROM entrance_exams WHERE exam_id = ?', [examId]);
  const exam = rows[0];
  if (!exam) return null;
  const careers = await query(
    `SELECT c.slug, c.title FROM career_exams ce JOIN careers c ON c.career_id = ce.career_id
      WHERE ce.exam_id = ? ORDER BY c.title`,
    [examId]
  );
  const colleges = await query(
    `SELECT DISTINCT col.college_id, col.name, col.city, col.state
       FROM college_course_exams cce
       JOIN colleges col ON col.college_id = cce.college_id
      WHERE cce.exam_id = ? ORDER BY col.name`,
    [examId]
  );
  return { ...exam, careers, colleges };
}

// ---------------------------------------------------------------------
// Scholarships
// ---------------------------------------------------------------------
export async function listScholarships({ q, level, stream, category, verified, minAmount, page, limit, offset }) {
  const clauses = [];
  const params = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    clauses.push('(s.name LIKE ? OR s.provider LIKE ? OR s.eligibility LIKE ?)');
    params.push(like, like, like);
  }
  if (level) { clauses.push('s.education_level = ?'); params.push(level); }
  if (stream) { clauses.push("(s.stream = ? OR s.stream = 'All')"); params.push(stream); }
  if (category) { clauses.push('s.category = ?'); params.push(category); }
  if (verified === true) clauses.push('s.is_verified = TRUE');
  if (verified === false) clauses.push('s.is_verified = FALSE');
  if (minAmount !== null && minAmount !== undefined) {
    clauses.push('(s.amount IS NOT NULL AND s.amount >= ?)');
    params.push(minAmount);
  }
  const where = clauses.length ? `WHERE ${clauses.join(' AND ')}` : '';

  const rows = await query(
    `SELECT s.*,
            (SELECT GROUP_CONCAT(DISTINCT co.name ORDER BY co.name SEPARATOR ', ')
               FROM scholarship_courses sc JOIN courses co ON co.course_id = sc.course_id
              WHERE sc.scholarship_id = s.scholarship_id) AS eligible_courses
       FROM scholarships s
       ${where}
      ORDER BY s.is_verified DESC, s.amount DESC, s.name
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM scholarships s ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function scholarshipDetail(scholarshipId) {
  const rows = await query('SELECT * FROM scholarships WHERE scholarship_id = ?', [scholarshipId]);
  const scholarship = rows[0];
  if (!scholarship) return null;
  const courses = await query(
    `SELECT co.course_id, co.name, co.level FROM scholarship_courses sc
       JOIN courses co ON co.course_id = sc.course_id
      WHERE sc.scholarship_id = ? ORDER BY co.name`,
    [scholarshipId]
  );
  return { ...scholarship, courses };
}

export async function savedScholarshipIds(userId) {
  if (!userId) return [];
  const rows = await query(
    'SELECT scholarship_id FROM saved_scholarships WHERE user_id = ?', [userId]
  );
  return rows.map((row) => row.scholarship_id);
}

export async function savedScholarships(userId) {
  return query(
    `SELECT s.*, ss.created_at AS saved_at
       FROM saved_scholarships ss JOIN scholarships s ON s.scholarship_id = ss.scholarship_id
      WHERE ss.user_id = ? ORDER BY ss.created_at DESC`,
    [userId]
  );
}

export async function saveScholarship(userId, scholarshipId) {
  const rows = await query('SELECT scholarship_id FROM scholarships WHERE scholarship_id = ?', [scholarshipId]);
  if (!rows.length) return false;
  await query(
    `INSERT INTO saved_scholarships (user_id, scholarship_id) VALUES (?, ?)
     ON DUPLICATE KEY UPDATE created_at = created_at`,
    [userId, scholarshipId]
  );
  return true;
}

export async function unsaveScholarship(userId, scholarshipId) {
  await query(
    'DELETE FROM saved_scholarships WHERE user_id = ? AND scholarship_id = ?',
    [userId, scholarshipId]
  );
  return true;
}

export async function scholarshipOptions() {
  const [levels, streams, categories] = await Promise.all([
    query('SELECT DISTINCT education_level FROM scholarships ORDER BY education_level'),
    query('SELECT DISTINCT stream FROM scholarships ORDER BY stream'),
    query('SELECT DISTINCT category FROM scholarships ORDER BY category'),
  ]);
  return {
    levels: levels.map((row) => row.education_level),
    streams: streams.map((row) => row.stream),
    categories: categories.map((row) => row.category),
  };
}

// ---------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------
export async function listCourses() {
  return query('SELECT course_id, name, level, duration_years FROM courses ORDER BY level, name');
}
