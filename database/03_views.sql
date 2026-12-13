-- =====================================================================
-- AVENZA database views
-- Run after 02_seed_data.sql. These views are queried by the Express API.
-- =====================================================================
USE avenza_db;

-- Career catalogue with denormalised display lists (streams, skills, exams,
-- courses) built from the junction tables. GROUP_CONCAT is used only for
-- display; the underlying relations remain normalised.
CREATE OR REPLACE VIEW v_career_details AS
SELECT
  c.career_id,
  c.slug,
  c.title,
  cc.name AS category,
  c.description,
  c.eligibility,
  c.qualifications,
  c.minimum_marks,
  c.salary_min,
  c.salary_max,
  c.duration_years,
  c.growth,
  c.difficulty,
  c.is_demo,
  (SELECT GROUP_CONCAT(s.name ORDER BY s.name SEPARATOR ', ')
     FROM career_streams cs JOIN streams s ON s.stream_id = cs.stream_id
    WHERE cs.career_id = c.career_id) AS streams,
  (SELECT GROUP_CONCAT(k.name ORDER BY k.name SEPARATOR ', ')
     FROM career_skills ck JOIN skills k ON k.skill_id = ck.skill_id
    WHERE ck.career_id = c.career_id AND ck.importance = 'core') AS core_skills,
  (SELECT GROUP_CONCAT(k.name ORDER BY k.name SEPARATOR ', ')
     FROM career_skills ck JOIN skills k ON k.skill_id = ck.skill_id
    WHERE ck.career_id = c.career_id AND ck.importance = 'supporting') AS tools,
  (SELECT GROUP_CONCAT(e.name ORDER BY e.name SEPARATOR ', ')
     FROM career_exams ce JOIN entrance_exams e ON e.exam_id = ce.exam_id
    WHERE ce.career_id = c.career_id) AS exams,
  (SELECT GROUP_CONCAT(co.name ORDER BY co.name SEPARATOR ', ')
     FROM career_courses cco JOIN courses co ON co.course_id = cco.course_id
    WHERE cco.career_id = c.career_id) AS courses,
  (SELECT GROUP_CONCAT(rc.title ORDER BY rc.title SEPARATOR ', ')
     FROM career_related cr JOIN careers rc ON rc.career_id = cr.related_career_id
    WHERE cr.career_id = c.career_id) AS related_careers,
  (SELECT COUNT(*) FROM roadmap_steps rs
     JOIN roadmaps rm ON rm.roadmap_id = rs.roadmap_id
    WHERE rm.career_id = c.career_id) AS step_count
FROM careers c
JOIN career_categories cc ON cc.category_id = c.category_id;

-- Historical recommendation summary used by the assessment history pages.
CREATE OR REPLACE VIEW v_career_recommendation_summary AS
SELECT
  r.recommendation_id,
  r.assessment_id,
  a.user_id,
  u.full_name AS user_name,
  a.submitted_at,
  r.rank_no,
  c.slug AS career_slug,
  c.title AS career_title,
  cc.name AS category,
  r.match_score,
  CASE
    WHEN r.match_score >= 85 THEN 'Excellent'
    WHEN r.match_score >= 70 THEN 'Strong'
    WHEN r.match_score >= 50 THEN 'Moderate'
    WHEN r.match_score >= 30 THEN 'Exploratory'
    ELSE 'Low'
  END AS score_band,
  r.explanation
FROM recommendations r
JOIN assessments a ON a.assessment_id = r.assessment_id
JOIN users u ON u.user_id = a.user_id
JOIN careers c ON c.career_id = r.career_id
JOIN career_categories cc ON cc.category_id = c.category_id;

-- Per-user roadmap completion. Percentage is derived from real step counts.
CREATE OR REPLACE VIEW v_user_roadmap_progress AS
SELECT
  u.user_id,
  rm.career_id,
  c.slug AS career_slug,
  c.title AS career_title,
  COUNT(rs.step_id) AS total_steps,
  COUNT(up.step_id) AS completed_steps,
  ROUND(COUNT(up.step_id) / NULLIF(COUNT(rs.step_id), 0) * 100, 2) AS completion_pct,
  MAX(up.completed_at) AS last_completed_at
FROM users u
CROSS JOIN roadmaps rm
JOIN careers c ON c.career_id = rm.career_id
JOIN roadmap_steps rs ON rs.roadmap_id = rm.roadmap_id
LEFT JOIN user_roadmap_progress up
  ON up.step_id = rs.step_id AND up.user_id = u.user_id
GROUP BY u.user_id, rm.career_id, c.slug, c.title;

-- College and course information with linked exams, joined relationally.
CREATE OR REPLACE VIEW v_college_course_details AS
SELECT
  col.college_id,
  col.name AS college_name,
  col.state,
  col.city,
  col.institution_type,
  col.fee_min,
  col.fee_max,
  col.is_demo,
  co.course_id,
  co.name AS course_name,
  co.level,
  co.duration_years,
  cc.annual_fee,
  cc.seats,
  (SELECT GROUP_CONCAT(DISTINCT e.name ORDER BY e.name SEPARATOR ', ')
     FROM college_course_exams cce
     JOIN entrance_exams e ON e.exam_id = cce.exam_id
    WHERE cce.college_id = col.college_id AND cce.course_id = co.course_id) AS exams
FROM colleges col
JOIN college_courses cc ON cc.college_id = col.college_id
JOIN courses co ON co.course_id = cc.course_id;

CREATE OR REPLACE VIEW v_scholarship_details AS
SELECT
  s.scholarship_id,
  s.name,
  s.provider,
  s.category,
  s.education_level,
  s.stream,
  s.eligibility,
  s.amount,
  s.is_verified,
  s.official_url,
  s.notes,
  (SELECT GROUP_CONCAT(co.name ORDER BY co.name SEPARATOR ', ')
     FROM scholarship_courses sc JOIN courses co ON co.course_id = sc.course_id
    WHERE sc.scholarship_id = s.scholarship_id) AS eligible_courses
FROM scholarships s;

-- Saved careers with the latest stored compatibility score for that user.
CREATE OR REPLACE VIEW v_saved_career_details AS
SELECT
  sc.user_id,
  c.slug AS career_slug,
  c.title,
  cc.name AS category,
  sc.personal_reason,
  sc.created_at,
  (SELECT r.match_score
     FROM recommendations r
     JOIN assessments a ON a.assessment_id = r.assessment_id
    WHERE a.user_id = sc.user_id AND r.career_id = sc.career_id
    ORDER BY a.submitted_at DESC LIMIT 1) AS latest_score
FROM saved_careers sc
JOIN careers c ON c.career_id = sc.career_id
JOIN career_categories cc ON cc.category_id = c.category_id;

-- Education budget aggregation: annual recurring costs, one-time costs,
-- assistance and the remaining estimated expense.
CREATE OR REPLACE VIEW v_budget_summary AS
SELECT
  bp.plan_id,
  bp.user_id,
  bp.plan_name,
  bp.course_name,
  bp.duration_years,
  COALESCE(SUM(CASE WHEN bi.item_type <> 'scholarship' AND bi.frequency <> 'one_time'
    THEN bi.amount * CASE bi.frequency WHEN 'monthly' THEN 12 ELSE 1 END END), 0) AS annual_cost,
  COALESCE(SUM(CASE WHEN bi.item_type <> 'scholarship' AND bi.frequency = 'one_time'
    THEN bi.amount END), 0) AS one_time_cost,
  COALESCE(SUM(CASE WHEN bi.item_type = 'scholarship' AND bi.frequency <> 'one_time'
    THEN bi.amount * CASE bi.frequency WHEN 'monthly' THEN 12 ELSE 1 END END), 0) AS annual_assistance,
  COALESCE(SUM(CASE WHEN bi.item_type = 'scholarship' AND bi.frequency = 'one_time'
    THEN bi.amount END), 0) AS one_time_assistance,
  COALESCE(SUM(CASE WHEN bi.item_type <> 'scholarship' AND bi.frequency <> 'one_time'
    THEN bi.amount * CASE bi.frequency WHEN 'monthly' THEN 12 ELSE 1 END END), 0) * bp.duration_years
    + COALESCE(SUM(CASE WHEN bi.item_type <> 'scholarship' AND bi.frequency = 'one_time'
    THEN bi.amount END), 0) AS total_course_cost,
  COALESCE(SUM(CASE WHEN bi.item_type = 'scholarship' AND bi.frequency <> 'one_time'
    THEN bi.amount * CASE bi.frequency WHEN 'monthly' THEN 12 ELSE 1 END END), 0) * bp.duration_years
    + COALESCE(SUM(CASE WHEN bi.item_type = 'scholarship' AND bi.frequency = 'one_time'
    THEN bi.amount END), 0) AS total_assistance,
  GREATEST(
    COALESCE(SUM(CASE WHEN bi.item_type <> 'scholarship' AND bi.frequency <> 'one_time'
      THEN bi.amount * CASE bi.frequency WHEN 'monthly' THEN 12 ELSE 1 END END), 0) * bp.duration_years
    + COALESCE(SUM(CASE WHEN bi.item_type <> 'scholarship' AND bi.frequency = 'one_time'
      THEN bi.amount END), 0)
    - COALESCE(SUM(CASE WHEN bi.item_type = 'scholarship' AND bi.frequency <> 'one_time'
      THEN bi.amount * CASE bi.frequency WHEN 'monthly' THEN 12 ELSE 1 END END), 0) * bp.duration_years
    - COALESCE(SUM(CASE WHEN bi.item_type = 'scholarship' AND bi.frequency = 'one_time'
      THEN bi.amount END), 0),
    0
  ) AS remaining_expense
FROM budget_plans bp
LEFT JOIN budget_items bi ON bi.plan_id = bp.plan_id
GROUP BY bp.plan_id, bp.user_id, bp.plan_name, bp.course_name, bp.duration_years;

-- Assessment history with aggregate recommendation scores.
CREATE OR REPLACE VIEW v_assessment_history AS
SELECT
  a.assessment_id,
  a.user_id,
  u.full_name AS user_name,
  a.submitted_at,
  a.engine_version,
  a.source,
  COUNT(r.recommendation_id) AS recommendation_count,
  ROUND(AVG(r.match_score), 2) AS average_score,
  MAX(r.match_score) AS best_score,
  (SELECT c.title
     FROM recommendations r2 JOIN careers c ON c.career_id = r2.career_id
    WHERE r2.assessment_id = a.assessment_id
    ORDER BY r2.rank_no LIMIT 1) AS top_career
FROM assessments a
JOIN users u ON u.user_id = a.user_id
LEFT JOIN recommendations r ON r.assessment_id = a.assessment_id
GROUP BY a.assessment_id, a.user_id, u.full_name, a.submitted_at, a.engine_version, a.source;

-- Single-row administrative statistics used by the admin dashboard.
CREATE OR REPLACE VIEW v_admin_statistics AS
SELECT
  (SELECT COUNT(*) FROM users) AS total_users,
  (SELECT COUNT(*) FROM users WHERE role_id = 1) AS total_students,
  (SELECT COUNT(*) FROM careers) AS total_careers,
  (SELECT COUNT(*) FROM career_categories) AS total_categories,
  (SELECT COUNT(*) FROM colleges) AS total_colleges,
  (SELECT COUNT(*) FROM entrance_exams) AS total_exams,
  (SELECT COUNT(*) FROM scholarships) AS total_scholarships,
  (SELECT COUNT(*) FROM assessments) AS total_assessments,
  (SELECT COUNT(*) FROM recommendations) AS total_recommendations,
  (SELECT COUNT(*) FROM saved_careers) AS total_saved_careers,
  (SELECT COUNT(*) FROM user_roadmap_progress) AS total_completed_steps;
