import { query, withTransaction } from '../config/db.js';
import { escapeLike } from '../utils/validation.js';

// ---------------------------------------------------------------------
// Shared helpers
// ---------------------------------------------------------------------
async function nameIdMap(table, idColumn, nameColumn = 'name') {
  const rows = await query(`SELECT ${idColumn} AS id, ${nameColumn} AS name FROM ${table}`);
  return new Map(rows.map((row) => [row.name, row.id]));
}

async function replaceCareerJunctions(connection, careerId, data) {
  await connection.execute('DELETE FROM career_streams WHERE career_id = ?', [careerId]);
  await connection.execute('DELETE FROM career_skills WHERE career_id = ?', [careerId]);
  await connection.execute('DELETE FROM career_interests WHERE career_id = ?', [careerId]);
  await connection.execute('DELETE FROM career_exams WHERE career_id = ?', [careerId]);
  await connection.execute('DELETE FROM career_courses WHERE career_id = ?', [careerId]);
  await connection.execute('DELETE FROM career_related WHERE career_id = ?', [careerId]);

  if (data.streams?.length) {
    const map = await nameIdMap('streams', 'stream_id');
    for (const name of data.streams) {
      if (!map.has(name)) throw Object.assign(new Error(`Unknown stream: ${name}`), { status: 400 });
      await connection.execute(
        'INSERT INTO career_streams (career_id, stream_id) VALUES (?, ?)', [careerId, map.get(name)]
      );
    }
  }
  if (data.skills?.length) {
    const map = await nameIdMap('skills', 'skill_id');
    for (const name of data.skills) {
      if (!map.has(name)) throw Object.assign(new Error(`Unknown skill: ${name}`), { status: 400 });
      await connection.execute(
        "INSERT INTO career_skills (career_id, skill_id, importance) VALUES (?, ?, 'core')",
        [careerId, map.get(name)]
      );
    }
  }
  if (data.tools?.length) {
    const map = await nameIdMap('skills', 'skill_id');
    for (const name of data.tools) {
      if (!map.has(name)) throw Object.assign(new Error(`Unknown skill: ${name}`), { status: 400 });
      await connection.execute(
        `INSERT INTO career_skills (career_id, skill_id, importance) VALUES (?, ?, 'supporting')
         ON DUPLICATE KEY UPDATE importance = 'core'`,
        [careerId, map.get(name)]
      );
    }
  }
  if (data.interests?.length) {
    const map = await nameIdMap('interests', 'interest_id');
    for (const name of data.interests) {
      if (!map.has(name)) throw Object.assign(new Error(`Unknown interest: ${name}`), { status: 400 });
      await connection.execute(
        'INSERT INTO career_interests (career_id, interest_id) VALUES (?, ?)',
        [careerId, map.get(name)]
      );
    }
  }
  if (data.exams?.length) {
    const map = await nameIdMap('entrance_exams', 'exam_id');
    for (const name of data.exams) {
      if (!map.has(name)) throw Object.assign(new Error(`Unknown exam: ${name}`), { status: 400 });
      await connection.execute(
        'INSERT INTO career_exams (career_id, exam_id) VALUES (?, ?)',
        [careerId, map.get(name)]
      );
    }
  }
  if (data.courses?.length) {
    const map = await nameIdMap('courses', 'course_id');
    for (const name of data.courses) {
      if (!map.has(name)) throw Object.assign(new Error(`Unknown course: ${name}`), { status: 400 });
      await connection.execute(
        'INSERT INTO career_courses (career_id, course_id) VALUES (?, ?)',
        [careerId, map.get(name)]
      );
    }
  }
  if (data.related?.length) {
    const map = await nameIdMap('careers', 'career_id', 'slug');
    for (const slug of data.related) {
      const relatedId = map.get(slug);
      if (!relatedId) throw Object.assign(new Error(`Unknown related career: ${slug}`), { status: 400 });
      if (relatedId === careerId) continue;
      await connection.execute(
        'INSERT INTO career_related (career_id, related_career_id) VALUES (?, ?)',
        [careerId, relatedId]
      );
    }
  }
}

const CAREER_COLUMNS = [
  'title', 'slug', 'category_id', 'description', 'eligibility', 'qualifications',
  'minimum_marks', 'salary_min', 'salary_max', 'duration_years', 'growth', 'difficulty', 'is_demo',
];

export async function stats() {
  const rows = await query('SELECT * FROM v_admin_statistics');
  return rows[0] ?? null;
}

export async function auditLogs({ limit, offset }) {
  const rows = await query(
    `SELECT al.log_id, al.actor_user_id, u.full_name AS actor_name, al.action,
            al.table_name, al.record_id, al.details, al.created_at
       FROM audit_logs al LEFT JOIN users u ON u.user_id = al.actor_user_id
      ORDER BY al.log_id DESC
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`
  );
  const countRows = await query('SELECT COUNT(*) AS total FROM audit_logs');
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

// ---------------------------------------------------------------------
// Careers
// ---------------------------------------------------------------------
export async function listCareers({ q = '', page, limit, offset }) {
  const params = [];
  let where = '';
  if (q) {
    where = 'WHERE (c.title LIKE ? OR c.slug LIKE ?)';
    const like = `%${escapeLike(q)}%`;
    params.push(like, like);
  }
  const rows = await query(
    `SELECT c.career_id, c.title, c.slug, c.category_id, cc.name AS category,
            c.minimum_marks, c.salary_min, c.salary_max, c.growth, c.difficulty, c.is_demo,
            (SELECT COUNT(*) FROM career_skills ck WHERE ck.career_id = c.career_id) AS skill_count,
            (SELECT COUNT(*) FROM roadmap_steps rs JOIN roadmaps rm ON rm.roadmap_id = rs.roadmap_id
              WHERE rm.career_id = c.career_id) AS step_count
       FROM careers c JOIN career_categories cc ON cc.category_id = c.category_id
       ${where}
      ORDER BY c.title
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM careers c ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function careerById(careerId) {
  const rows = await query(
    `SELECT c.*, cc.name AS category FROM careers c
       JOIN career_categories cc ON cc.category_id = c.category_id
      WHERE c.career_id = ?`,
    [careerId]
  );
  const career = rows[0];
  if (!career) return null;
  const [streams, skills, interests, exams, courses, related] = await Promise.all([
    query('SELECT s.name FROM career_streams cs JOIN streams s ON s.stream_id = cs.stream_id WHERE cs.career_id = ? ORDER BY s.name', [careerId]),
    query('SELECT s.name, ck.importance FROM career_skills ck JOIN skills s ON s.skill_id = ck.skill_id WHERE ck.career_id = ? ORDER BY ck.importance, s.name', [careerId]),
    query('SELECT i.name FROM career_interests ci JOIN interests i ON i.interest_id = ci.interest_id WHERE ci.career_id = ? ORDER BY i.name', [careerId]),
    query('SELECT e.name FROM career_exams ce JOIN entrance_exams e ON e.exam_id = ce.exam_id WHERE ce.career_id = ? ORDER BY e.name', [careerId]),
    query('SELECT co.name FROM career_courses cco JOIN courses co ON co.course_id = cco.course_id WHERE cco.career_id = ? ORDER BY co.name', [careerId]),
    query('SELECT c.slug FROM career_related cr JOIN careers c ON c.career_id = cr.related_career_id WHERE cr.career_id = ? ORDER BY c.title', [careerId]),
  ]);
  return {
    ...career,
    streams: streams.map((row) => row.name),
    skills: skills.filter((row) => row.importance === 'core').map((row) => row.name),
    tools: skills.filter((row) => row.importance === 'supporting').map((row) => row.name),
    interests: interests.map((row) => row.name),
    exams: exams.map((row) => row.name),
    courses: courses.map((row) => row.name),
    related: related.map((row) => row.slug),
  };
}

function careerParams(data) {
  return [
    data.title, data.slug, data.categoryId, data.description, data.eligibility,
    data.qualifications, data.minimumMarks, data.salaryMin, data.salaryMax,
    data.durationYears, data.growth, data.difficulty, data.isDemo,
  ];
}

export async function createCareer(data) {
  const careerId = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO careers (${CAREER_COLUMNS.join(', ')}) VALUES (${CAREER_COLUMNS.map(() => '?').join(', ')})`,
      careerParams(data)
    );
    await replaceCareerJunctions(connection, result.insertId, data);
    return result.insertId;
  });
  return careerById(careerId);
}

export async function updateCareer(careerId, actorId, data) {
  const existing = await query('SELECT career_id FROM careers WHERE career_id = ?', [careerId]);
  if (!existing.length) return null;
  await withTransaction(async (connection) => {
    // The audit trigger reads this session variable on the same connection.
    await connection.query(`SET @current_user_id = ${Number(actorId)}`);
    await connection.execute(
      `UPDATE careers SET ${CAREER_COLUMNS.map((column) => `${column} = ?`).join(', ')}
        WHERE career_id = ?`,
      [...careerParams(data), careerId]
    );
    await replaceCareerJunctions(connection, careerId, data);
  });
  return careerById(careerId);
}

export async function deleteCareer(careerId) {
  const result = await query('DELETE FROM careers WHERE career_id = ?', [careerId]);
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// Categories & skills
// ---------------------------------------------------------------------
export async function listCategories() {
  return query(
    `SELECT cc.category_id, cc.name, cc.slug, cc.description,
            COUNT(c.career_id) AS career_count
       FROM career_categories cc LEFT JOIN careers c ON c.category_id = cc.category_id
      GROUP BY cc.category_id, cc.name, cc.slug, cc.description
      ORDER BY cc.name`
  );
}

export async function createCategory({ name, slug, description }) {
  const result = await query(
    'INSERT INTO career_categories (name, slug, description) VALUES (?, ?, ?)',
    [name, slug, description]
  );
  return result.insertId;
}

export async function updateCategory(categoryId, { name, slug, description }) {
  const result = await query(
    'UPDATE career_categories SET name = ?, slug = ?, description = ? WHERE category_id = ?',
    [name, slug, description, categoryId]
  );
  return result.affectedRows > 0;
}

export async function deleteCategory(categoryId) {
  const result = await query('DELETE FROM career_categories WHERE category_id = ?', [categoryId]);
  return result.affectedRows > 0;
}

export async function listSkills() {
  return query(
    `SELECT s.skill_id, s.name, s.skill_type,
            (SELECT COUNT(*) FROM career_skills ck WHERE ck.skill_id = s.skill_id) AS career_count
       FROM skills s ORDER BY s.skill_type, s.name`
  );
}

export async function createSkill({ name, skillType }) {
  const result = await query(
    'INSERT INTO skills (name, skill_type) VALUES (?, ?)', [name, skillType]
  );
  return result.insertId;
}

export async function updateSkill(skillId, { name, skillType }) {
  const result = await query(
    'UPDATE skills SET name = ?, skill_type = ? WHERE skill_id = ?', [name, skillType, skillId]
  );
  return result.affectedRows > 0;
}

export async function deleteSkill(skillId) {
  const result = await query('DELETE FROM skills WHERE skill_id = ?', [skillId]);
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// Roadmaps
// ---------------------------------------------------------------------
export async function roadmapByCareerId(careerId) {
  const rows = await query('SELECT * FROM roadmaps WHERE career_id = ?', [careerId]);
  const roadmap = rows[0];
  if (!roadmap) return { roadmap: null, steps: [] };
  const steps = await query(
    'SELECT step_id, step_no, title, description, resource, activity, duration_weeks FROM roadmap_steps WHERE roadmap_id = ? ORDER BY step_no',
    [roadmap.roadmap_id]
  );
  return { roadmap, steps };
}

export async function saveRoadmap(careerId, { title, description, steps }) {
  return withTransaction(async (connection) => {
    const [existing] = await connection.execute('SELECT roadmap_id FROM roadmaps WHERE career_id = ?', [careerId]);
    let roadmapId;
    if (existing.length) {
      roadmapId = existing[0].roadmap_id;
      await connection.execute(
        'UPDATE roadmaps SET title = ?, description = ? WHERE roadmap_id = ?',
        [title, description, roadmapId]
      );
    } else {
      const [result] = await connection.execute(
        'INSERT INTO roadmaps (career_id, title, description) VALUES (?, ?, ?)',
        [careerId, title, description]
      );
      roadmapId = result.insertId;
    }

    const keepIds = steps.filter((step) => step.id).map((step) => Number(step.id));
    if (keepIds.length) {
      await connection.execute(
        `DELETE FROM roadmap_steps WHERE roadmap_id = ? AND step_id NOT IN (${keepIds.map(() => '?').join(',')})`,
        [roadmapId, ...keepIds]
      );
    } else {
      await connection.execute('DELETE FROM roadmap_steps WHERE roadmap_id = ?', [roadmapId]);
    }

    for (let index = 0; index < steps.length; index += 1) {
      const step = steps[index];
      if (step.id && keepIds.includes(Number(step.id))) {
        await connection.execute(
          `UPDATE roadmap_steps SET step_no = ?, title = ?, description = ?, resource = ?, activity = ?, duration_weeks = ?
            WHERE step_id = ? AND roadmap_id = ?`,
          [index + 1, step.title, step.description, step.resource, step.activity, step.durationWeeks, step.id, roadmapId]
        );
      } else {
        await connection.execute(
          `INSERT INTO roadmap_steps (roadmap_id, step_no, title, description, resource, activity, duration_weeks)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [roadmapId, index + 1, step.title, step.description, step.resource, step.activity, step.durationWeeks]
        );
      }
    }
    return roadmapId;
  });
}

// ---------------------------------------------------------------------
// Colleges
// ---------------------------------------------------------------------
export async function listColleges({ q = '', limit, offset }) {
  const params = [];
  let where = '';
  if (q) {
    where = 'WHERE (col.name LIKE ? OR col.city LIKE ? OR col.state LIKE ?)';
    const like = `%${escapeLike(q)}%`;
    params.push(like, like, like);
  }
  const rows = await query(
    `SELECT col.*,
            (SELECT COUNT(*) FROM college_courses cc WHERE cc.college_id = col.college_id) AS course_count
       FROM colleges col ${where}
      ORDER BY col.name LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM colleges col ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function collegeById(collegeId) {
  const rows = await query('SELECT * FROM colleges WHERE college_id = ?', [collegeId]);
  const college = rows[0];
  if (!college) return null;
  const courses = await query(
    `SELECT cc.course_id, co.name, cc.annual_fee, cc.seats,
            (SELECT GROUP_CONCAT(cce.exam_id ORDER BY cce.exam_id)
               FROM college_course_exams cce
              WHERE cce.college_id = cc.college_id AND cce.course_id = cc.course_id) AS exam_ids
       FROM college_courses cc JOIN courses co ON co.course_id = cc.course_id
      WHERE cc.college_id = ? ORDER BY co.name`,
    [collegeId]
  );
  return {
    ...college,
    courses: courses.map((row) => ({
      courseId: row.course_id,
      name: row.name,
      annualFee: row.annual_fee,
      seats: row.seats,
      examIds: row.exam_ids ? row.exam_ids.split(',').map(Number) : [],
    })),
  };
}

async function writeCollegeCourses(connection, collegeId, courses = []) {
  await connection.execute('DELETE FROM college_courses WHERE college_id = ?', [collegeId]);
  for (const course of courses) {
    await connection.execute(
      'INSERT INTO college_courses (college_id, course_id, annual_fee, seats) VALUES (?, ?, ?, ?)',
      [collegeId, course.courseId, course.annualFee, course.seats]
    );
    for (const examId of course.examIds ?? []) {
      await connection.execute(
        'INSERT INTO college_course_exams (college_id, course_id, exam_id) VALUES (?, ?, ?)',
        [collegeId, course.courseId, examId]
      );
    }
  }
}

export async function createCollege(data) {
  const collegeId = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO colleges (name, state, city, institution_type, fee_min, fee_max, website, is_demo, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.name, data.state, data.city, data.institutionType, data.feeMin, data.feeMax,
        data.website, data.isDemo, data.notes]
    );
    await writeCollegeCourses(connection, result.insertId, data.courses);
    return result.insertId;
  });
  return collegeById(collegeId);
}

export async function updateCollege(collegeId, data) {
  const existing = await query('SELECT college_id FROM colleges WHERE college_id = ?', [collegeId]);
  if (!existing.length) return null;
  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE colleges SET name = ?, state = ?, city = ?, institution_type = ?, fee_min = ?,
              fee_max = ?, website = ?, is_demo = ?, notes = ? WHERE college_id = ?`,
      [data.name, data.state, data.city, data.institutionType, data.feeMin, data.feeMax,
        data.website, data.isDemo, data.notes, collegeId]
    );
    await writeCollegeCourses(connection, collegeId, data.courses);
  });
  return collegeById(collegeId);
}

export async function deleteCollege(collegeId) {
  const result = await query('DELETE FROM colleges WHERE college_id = ?', [collegeId]);
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// Courses
// ---------------------------------------------------------------------
export async function listCourses() {
  return query(
    `SELECT co.course_id, co.name, co.level, co.duration_years,
            (SELECT COUNT(*) FROM college_courses cc WHERE cc.course_id = co.course_id) AS college_count,
            (SELECT COUNT(*) FROM career_courses cco WHERE cco.course_id = co.course_id) AS career_count
       FROM courses co
      ORDER BY co.level, co.name`
  );
}

export async function createCourse({ name, level, durationYears }) {
  const result = await query(
    'INSERT INTO courses (name, level, duration_years) VALUES (?, ?, ?)',
    [name, level, durationYears]
  );
  return result.insertId;
}

export async function updateCourse(courseId, { name, level, durationYears }) {
  const result = await query(
    'UPDATE courses SET name = ?, level = ?, duration_years = ? WHERE course_id = ?',
    [name, level, durationYears, courseId]
  );
  return result.affectedRows > 0;
}

export async function deleteCourse(courseId) {
  const result = await query('DELETE FROM courses WHERE course_id = ?', [courseId]);
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// Entrance exams
// ---------------------------------------------------------------------
export async function listExams({ q = '', limit, offset }) {
  const params = [];
  let where = '';
  if (q) {
    where = 'WHERE (e.name LIKE ? OR e.full_name LIKE ?)';
    const like = `%${escapeLike(q)}%`;
    params.push(like, like);
  }
  const rows = await query(
    `SELECT e.*, (SELECT COUNT(*) FROM career_exams ce WHERE ce.exam_id = e.exam_id) AS career_count
       FROM entrance_exams e ${where}
      ORDER BY e.name LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM entrance_exams e ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function createExam(data) {
  const result = await query(
    `INSERT INTO entrance_exams (name, full_name, website, eligibility, description)
     VALUES (?, ?, ?, ?, ?)`,
    [data.name, data.fullName, data.website, data.eligibility, data.description]
  );
  return result.insertId;
}

export async function updateExam(examId, data) {
  const result = await query(
    `UPDATE entrance_exams SET name = ?, full_name = ?, website = ?, eligibility = ?, description = ?
      WHERE exam_id = ?`,
    [data.name, data.fullName, data.website, data.eligibility, data.description, examId]
  );
  return result.affectedRows > 0;
}

export async function deleteExam(examId) {
  const result = await query('DELETE FROM entrance_exams WHERE exam_id = ?', [examId]);
  return result.affectedRows > 0;
}

// ---------------------------------------------------------------------
// Scholarships
// ---------------------------------------------------------------------
export async function listScholarships({ q = '', limit, offset }) {
  const params = [];
  let where = '';
  if (q) {
    where = 'WHERE (s.name LIKE ? OR s.provider LIKE ?)';
    const like = `%${escapeLike(q)}%`;
    params.push(like, like);
  }
  const rows = await query(
    `SELECT s.*, (SELECT COUNT(*) FROM saved_scholarships ss WHERE ss.scholarship_id = s.scholarship_id) AS saved_count
       FROM scholarships s ${where}
      ORDER BY s.name LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM scholarships s ${where}`, params);
  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

async function writeScholarshipCourses(connection, scholarshipId, courseIds = []) {
  await connection.execute('DELETE FROM scholarship_courses WHERE scholarship_id = ?', [scholarshipId]);
  for (const courseId of courseIds) {
    await connection.execute(
      'INSERT INTO scholarship_courses (scholarship_id, course_id) VALUES (?, ?)',
      [scholarshipId, courseId]
    );
  }
}

export async function createScholarship(data) {
  const scholarshipId = await withTransaction(async (connection) => {
    const [result] = await connection.execute(
      `INSERT INTO scholarships (name, provider, category, education_level, stream, eligibility,
              amount, is_verified, official_url, notes)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [data.name, data.provider, data.category, data.educationLevel, data.stream, data.eligibility,
        data.amount, data.isVerified, data.officialUrl, data.notes]
    );
    await writeScholarshipCourses(connection, result.insertId, data.courseIds);
    return result.insertId;
  });
  return scholarshipId;
}

export async function updateScholarship(scholarshipId, data) {
  const existing = await query('SELECT scholarship_id FROM scholarships WHERE scholarship_id = ?', [scholarshipId]);
  if (!existing.length) return null;
  await withTransaction(async (connection) => {
    await connection.execute(
      `UPDATE scholarships SET name = ?, provider = ?, category = ?, education_level = ?,
              stream = ?, eligibility = ?, amount = ?, is_verified = ?, official_url = ?, notes = ?
        WHERE scholarship_id = ?`,
      [data.name, data.provider, data.category, data.educationLevel, data.stream, data.eligibility,
        data.amount, data.isVerified, data.officialUrl, data.notes, scholarshipId]
    );
    await writeScholarshipCourses(connection, scholarshipId, data.courseIds);
  });
  return true;
}

export async function deleteScholarship(scholarshipId) {
  const result = await query('DELETE FROM scholarships WHERE scholarship_id = ?', [scholarshipId]);
  return result.affectedRows > 0;
}
