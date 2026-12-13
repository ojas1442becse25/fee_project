import { query } from '../config/db.js';
import { escapeLike } from '../utils/validation.js';

const SORTS = {
  title: 'cd.title ASC',
  salary_desc: 'cd.salary_max DESC, cd.salary_min DESC',
  salary_asc: 'cd.salary_min ASC',
  growth: "FIELD(cd.growth, 'Very High', 'High', 'Moderate'), cd.title ASC",
  marks: 'cd.minimum_marks ASC, cd.title ASC',
};

function listWhere({ q, category, stream, growth, maxMarks }) {
  const clauses = [];
  const params = [];
  if (q) {
    const like = `%${escapeLike(q)}%`;
    clauses.push(`(
      cd.title LIKE ? OR cd.description LIKE ? OR cd.category LIKE ?
      OR EXISTS (SELECT 1 FROM career_skills ck JOIN skills s ON s.skill_id = ck.skill_id
                 WHERE ck.career_id = cd.career_id AND s.name LIKE ?)
      OR EXISTS (SELECT 1 FROM career_exams ce JOIN entrance_exams e ON e.exam_id = ce.exam_id
                 WHERE ce.career_id = cd.career_id AND e.name LIKE ?)
      OR EXISTS (SELECT 1 FROM career_courses cco JOIN courses co ON co.course_id = cco.course_id
                 WHERE cco.career_id = cd.career_id AND co.name LIKE ?)
    )`);
    params.push(like, like, like, like, like, like);
  }
  if (category) {
    clauses.push('cd.category = ?');
    params.push(category);
  }
  if (stream) {
    clauses.push(`EXISTS (
      SELECT 1 FROM career_streams cs JOIN streams st ON st.stream_id = cs.stream_id
       WHERE cs.career_id = cd.career_id AND st.name = ?
    )`);
    params.push(stream);
  }
  if (growth) {
    clauses.push('cd.growth = ?');
    params.push(growth);
  }
  if (maxMarks !== null && maxMarks !== undefined) {
    clauses.push('cd.minimum_marks <= ?');
    params.push(maxMarks);
  }
  return { where: clauses.length ? `WHERE ${clauses.join(' AND ')}` : '', params };
}

export async function listCareers(options) {
  const { q = '', category = '', stream = '', growth = '', maxMarks = null, sort = 'title', page, limit, offset } = options;
  const { where, params } = listWhere({ q, category, stream, growth, maxMarks });
  const order = SORTS[sort] ?? SORTS.title;

  // LIMIT/OFFSET are validated integers produced by pagination(), so they are
  // inlined to keep mysql2 from sending them as prepared-statement doubles.
  const rows = await query(
    `SELECT cd.* FROM v_career_details cd
      ${where}
      ORDER BY ${order}
      LIMIT ${Number(limit)} OFFSET ${Number(offset)}`,
    params
  );
  const countRows = await query(`SELECT COUNT(*) AS total FROM v_career_details cd ${where}`, params);

  return { rows, total: Number(countRows[0]?.total ?? 0) };
}

export async function listFeatured(limit = 9) {
  return query(
    `SELECT career_id, slug, title, category FROM careers c
      JOIN career_categories cc ON cc.category_id = c.category_id
      ORDER BY FIELD(cc.name, 'Technology', 'Artificial Intelligence', 'Data Science', 'Medical', 'Design'), c.title
      LIMIT ${Number(limit)}`
  );
}

export async function findBySlug(slug) {
  const rows = await query('SELECT * FROM v_career_details WHERE slug = ?', [slug]);
  const base = rows[0];
  if (!base) return null;

  const [interests, skills, exams, courses, related, colleges] = await Promise.all([
    query(
      `SELECT i.name FROM career_interests ci JOIN interests i ON i.interest_id = ci.interest_id
        WHERE ci.career_id = ? ORDER BY i.name`,
      [base.career_id]
    ),
    query(
      `SELECT s.name, ck.importance FROM career_skills ck JOIN skills s ON s.skill_id = ck.skill_id
        WHERE ck.career_id = ? ORDER BY ck.importance, s.name`,
      [base.career_id]
    ),
    query(
      `SELECT e.exam_id, e.name, e.full_name, e.website, e.eligibility, e.description
         FROM career_exams ce JOIN entrance_exams e ON e.exam_id = ce.exam_id
        WHERE ce.career_id = ? ORDER BY e.name`,
      [base.career_id]
    ),
    query(
      `SELECT co.course_id, co.name, co.level, co.duration_years
         FROM career_courses cco JOIN courses co ON co.course_id = cco.course_id
        WHERE cco.career_id = ? ORDER BY co.name`,
      [base.career_id]
    ),
    query(
      `SELECT c.slug, c.title FROM career_related cr JOIN careers c ON c.career_id = cr.related_career_id
        WHERE cr.career_id = ? ORDER BY c.title`,
      [base.career_id]
    ),
    query(
      `SELECT DISTINCT col.college_id, col.name, col.city, col.state
         FROM college_courses cc
         JOIN colleges col ON col.college_id = cc.college_id
         JOIN career_courses cco ON cco.course_id = cc.course_id
        WHERE cco.career_id = ?
        ORDER BY col.name LIMIT 6`,
      [base.career_id]
    ),
  ]);
  const roadmapRows = await query(
    `SELECT roadmap_id, title, description FROM roadmaps WHERE career_id = ?`,
    [base.career_id]
  );
  const roadmap = roadmapRows[0] ?? null;
  if (roadmap) {
    roadmap.steps = await query(
      `SELECT step_id, step_no, title, description, resource, activity, duration_weeks
         FROM roadmap_steps WHERE roadmap_id = ? ORDER BY step_no`,
      [roadmap.roadmap_id]
    );
  }

  return buildCareer(base, { interests, skills, exams, courses, related, colleges, roadmap });
}

export function buildCareer(base, extra = {}) {
  const skillRows = extra.skills ?? [];
  const core = skillRows.filter((row) => row.importance === 'core').map((row) => row.name);
  const tools = skillRows.filter((row) => row.importance === 'supporting').map((row) => row.name);
  return {
    id: base.slug,
    careerId: base.career_id,
    slug: base.slug,
    title: base.title,
    category: base.category,
    description: base.description,
    eligibility: base.eligibility,
    qualifications: base.qualifications,
    interests: extra.interests?.map((row) => row.name) ?? [],
    requiredSkills: core,
    tools: tools.length ? tools : (base.tools ? base.tools.split(', ') : []),
    recommendedStreams: extra.streams ?? (base.streams ? base.streams.split(', ') : []),
    minimumMarks: Number(base.minimum_marks),
    salaryMin: Number(base.salary_min),
    salaryMax: Number(base.salary_max),
    salary: `₹${Number(base.salary_min)}L – ₹${Number(base.salary_max)}L`,
    growth: base.growth,
    difficulty: base.difficulty,
    durationYears: Number(base.duration_years),
    isDemo: Boolean(base.is_demo),
    exams: extra.exams ?? [],
    courses: extra.courses ?? [],
    related: extra.related ?? [],
    colleges: extra.colleges ?? [],
    roadmap: extra.roadmap
      ? {
          id: extra.roadmap.roadmap_id,
          title: extra.roadmap.title,
          description: extra.roadmap.description,
          steps: (extra.roadmap.steps ?? []).map((step) => ({
            id: step.step_id,
            stepNo: step.step_no,
            title: step.title,
            description: step.description,
            resource: step.resource,
            activity: step.activity,
            durationWeeks: step.duration_weeks,
            completed: Boolean(step.completed),
          })),
        }
      : null,
    stepCount: Number(base.step_count ?? 0),
  };
}

export async function detailsForSlugs(slugs = []) {
  if (!slugs.length) return new Map();
  const placeholders = slugs.map(() => '?').join(',');
  const [bases, interests, skills, exams] = await Promise.all([
    query(`SELECT * FROM v_career_details WHERE slug IN (${placeholders})`, slugs),
    query(
      `SELECT ci.career_id, i.name FROM career_interests ci
        JOIN interests i ON i.interest_id = ci.interest_id
        JOIN careers c ON c.career_id = ci.career_id
       WHERE c.slug IN (${placeholders})`, slugs
    ),
    query(
      `SELECT ck.career_id, s.name, ck.importance FROM career_skills ck
        JOIN skills s ON s.skill_id = ck.skill_id
        JOIN careers c ON c.career_id = ck.career_id
       WHERE c.slug IN (${placeholders})`, slugs
    ),
    query(
      `SELECT ce.career_id, e.name FROM career_exams ce
        JOIN entrance_exams e ON e.exam_id = ce.exam_id
        JOIN careers c ON c.career_id = ce.career_id
       WHERE c.slug IN (${placeholders})`, slugs
    ),
  ]);
  const group = (rows) => {
    const map = new Map();
    for (const row of rows) {
      if (!map.has(row.career_id)) map.set(row.career_id, []);
      map.get(row.career_id).push(row);
    }
    return map;
  };
  const interestMap = group(interests);
  const skillMap = group(skills);
  const examMap = group(exams);

  return new Map(bases.map((base) => [base.slug, buildCareer(base, {
    interests: interestMap.get(base.career_id) ?? [],
    skills: skillMap.get(base.career_id) ?? [],
    exams: examMap.get(base.career_id) ?? [],
  })]));
}

export async function allScoringCareers() {
  const [careers, interests, skills, streams] = await Promise.all([
    query(
      `SELECT c.career_id, c.slug, c.title, c.minimum_marks, c.salary_min, c.salary_max,
              c.growth, c.difficulty, cc.name AS category
         FROM careers c JOIN career_categories cc ON cc.category_id = c.category_id`
    ),
    query(
      `SELECT ci.career_id, i.name FROM career_interests ci JOIN interests i ON i.interest_id = ci.interest_id`
    ),
    query(
      `SELECT ck.career_id, s.name FROM career_skills ck JOIN skills s ON s.skill_id = ck.skill_id
        WHERE ck.importance = 'core'`
    ),
    query(
      `SELECT cs.career_id, st.name FROM career_streams cs JOIN streams st ON st.stream_id = cs.stream_id`
    ),
  ]);
  const group = (rows) => {
    const map = new Map();
    for (const row of rows) {
      if (!map.has(row.career_id)) map.set(row.career_id, []);
      map.get(row.career_id).push(row.name);
    }
    return map;
  };
  const interestMap = group(interests);
  const skillMap = group(skills);
  const streamMap = group(streams);

  return careers.map((career) => ({
    careerId: career.career_id,
    slug: career.slug,
    title: career.title,
    category: career.category,
    minimumMarks: Number(career.minimum_marks),
    salaryMin: Number(career.salary_min),
    salaryMax: Number(career.salary_max),
    growth: career.growth,
    difficulty: career.difficulty,
    interests: interestMap.get(career.career_id) ?? [],
    requiredSkills: skillMap.get(career.career_id) ?? [],
    recommendedStreams: streamMap.get(career.career_id) ?? [],
  }));
}

export async function categories() {  return query(
    `SELECT cc.category_id, cc.name, cc.slug, COUNT(c.career_id) AS career_count
       FROM career_categories cc LEFT JOIN careers c ON c.category_id = cc.category_id
      GROUP BY cc.category_id, cc.name, cc.slug ORDER BY cc.name`
  );
}

export async function streams() {
  return query('SELECT stream_id, name FROM streams ORDER BY name');
}

export async function skills() {
  return query('SELECT skill_id, name, skill_type FROM skills ORDER BY skill_type, name');
}

export async function courses() {
  return query('SELECT course_id, name, level, duration_years FROM courses ORDER BY level, name');
}

// Careers that share the most required skills with the supplied career.
// Used by the "backup careers" and "career switching" features.
export async function similarCareers(careerId, limit = 6) {
  return query(
    `SELECT c.career_id, c.slug, c.title, cc.name AS category, c.salary_min, c.salary_max,
            c.growth, c.difficulty, c.minimum_marks,
            COUNT(*) AS shared_count,
            GROUP_CONCAT(s.name ORDER BY s.name SEPARATOR ', ') AS shared_skills
       FROM career_skills base
       JOIN career_skills other
         ON other.skill_id = base.skill_id AND other.career_id <> base.career_id
       JOIN skills s ON s.skill_id = base.skill_id
       JOIN careers c ON c.career_id = other.career_id
       JOIN career_categories cc ON cc.category_id = c.category_id
      WHERE base.career_id = ?
      GROUP BY c.career_id, c.slug, c.title, cc.name, c.salary_min, c.salary_max,
               c.growth, c.difficulty, c.minimum_marks
      ORDER BY shared_count DESC, c.title
      LIMIT ${Number(limit)}`,
    [careerId]
  );
}

// Transferable / missing skill analysis for moving from one career to another,
// or from a selected skill set to a target career.
export async function skillTransition(currentSlug, targetSlug) {
  const rows = await query(
    `SELECT c.slug, c.career_id FROM careers c WHERE c.slug IN (?, ?)`, [currentSlug, targetSlug]
  );
  const current = rows.find((row) => row.slug === currentSlug);
  const target = rows.find((row) => row.slug === targetSlug);
  if (!current || !target) return null;

  const skillRows = await query(
    `SELECT ck.career_id, s.name, ck.importance
       FROM career_skills ck JOIN skills s ON s.skill_id = ck.skill_id
      WHERE ck.career_id IN (?, ?)`,
    [current.career_id, target.career_id]
  );
  const currentSkills = new Set(
    skillRows.filter((row) => row.career_id === current.career_id).map((row) => row.name)
  );
  const targetSkills = skillRows.filter((row) => row.career_id === target.career_id);

  const transferable = [...new Set(
    targetSkills.filter((row) => currentSkills.has(row.name)).map((row) => row.name)
  )];
  const missing = targetSkills
    .filter((row) => !currentSkills.has(row.name) && row.importance === 'core')
    .map((row) => row.name);
  const extra = [...currentSkills].filter(
    (name) => !targetSkills.some((row) => row.name === name)
  );

  return {
    currentCareerId: current.career_id,
    targetCareerId: target.career_id,
    transferable,
    missing,
    extra,
  };
}

export async function skillSetTransition(skillNames = [], targetSlug) {
  const rows = await query('SELECT career_id, slug FROM careers WHERE slug = ?', [targetSlug]);
  const target = rows[0];
  if (!target) return null;

  const targetSkills = await query(
    `SELECT s.name, ck.importance
       FROM career_skills ck JOIN skills s ON s.skill_id = ck.skill_id
      WHERE ck.career_id = ?`,
    [target.career_id]
  );
  const currentSkills = new Set(skillNames.map((name) => String(name).trim()).filter(Boolean));
  const transferable = [...new Set(
    targetSkills.filter((row) => currentSkills.has(row.name)).map((row) => row.name)
  )];
  const missing = targetSkills
    .filter((row) => !currentSkills.has(row.name) && row.importance === 'core')
    .map((row) => row.name);
  const extra = [...currentSkills].filter(
    (name) => !targetSkills.some((row) => row.name === name)
  );

  return {
    targetCareerId: target.career_id,
    transferable,
    missing,
    extra,
  };
}

export async function similarCareersBySkills(skillNames = [], excludeSlug = '', limit = 4) {
  const clean = [...new Set(skillNames.map((name) => String(name).trim()).filter(Boolean))];
  if (!clean.length) return [];
  const placeholders = clean.map(() => '?').join(',');
  return query(
    `SELECT c.career_id, c.slug, c.title, cc.name AS category, c.salary_min, c.salary_max,
            c.growth, c.difficulty, c.minimum_marks,
            COUNT(DISTINCT s.skill_id) AS shared_count,
            GROUP_CONCAT(DISTINCT s.name ORDER BY s.name SEPARATOR ', ') AS shared_skills
       FROM career_skills ck
       JOIN skills s ON s.skill_id = ck.skill_id
       JOIN careers c ON c.career_id = ck.career_id
       JOIN career_categories cc ON cc.category_id = c.category_id
      WHERE s.name IN (${placeholders}) AND c.slug <> ?
      GROUP BY c.career_id, c.slug, c.title, cc.name, c.salary_min, c.salary_max,
               c.growth, c.difficulty, c.minimum_marks
      ORDER BY shared_count DESC, c.title
      LIMIT ${Number(limit)}`,
    [...clean, excludeSlug]
  );
}
