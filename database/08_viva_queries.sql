-- =====================================================================
-- AVENZA DBMS viva query bank (55 demonstrations)
-- Every query runs against the real application schema. Read the comment
-- above each query for the concept and expected behaviour.
-- =====================================================================
USE avenza_db;

-- ============================ DDL ====================================
-- 1. CREATE TABLE + constraints: an academic archive copy of careers.
DROP TABLE IF EXISTS demo_career_archive;
CREATE TABLE demo_career_archive (
  archive_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  career_id INT UNSIGNED NOT NULL,
  title VARCHAR(100) NOT NULL,
  archived_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_demo_archive_career UNIQUE (career_id)
) ENGINE = InnoDB;

-- 2. ALTER TABLE: add a column with a default, then add a check constraint.
ALTER TABLE demo_career_archive ADD COLUMN reason VARCHAR(120) NOT NULL DEFAULT 'academic demo';
ALTER TABLE demo_career_archive ADD CONSTRAINT chk_demo_reason CHECK (CHAR_LENGTH(reason) >= 3);

-- 3. CREATE INDEX on the archive table.
CREATE INDEX idx_demo_archive_title ON demo_career_archive (title);

-- 4. INSERT ... SELECT copies real AVENZA rows into the archive.
INSERT INTO demo_career_archive (career_id, title)
SELECT career_id, title FROM careers WHERE growth = 'Very High';

-- 5. UPDATE + DELETE on the academic table.
UPDATE demo_career_archive SET reason = 'updated during viva' WHERE career_id = 8;
DELETE FROM demo_career_archive WHERE career_id = 38;

-- 6. Clean up the DDL demonstration table.
DROP TABLE demo_career_archive;

-- ============================ DML ====================================
-- 7. INSERT / UPDATE / DELETE inside a transaction, then rollback so the
--    application data is unchanged.
START TRANSACTION;
INSERT INTO skills (name, skill_type) VALUES ('Viva Demo Skill', 'domain');
UPDATE skills SET skill_type = 'soft' WHERE name = 'Viva Demo Skill';
DELETE FROM skills WHERE name = 'Viva Demo Skill';
ROLLBACK;

-- 8. Simple projection with WHERE and ORDER BY.
SELECT title, salary_min, salary_max
FROM careers
WHERE salary_min >= 10
ORDER BY salary_max DESC
LIMIT 8;

-- 9. BETWEEN on an illustrative salary band (lakhs per annum).
SELECT title, salary_min, salary_max
FROM careers
WHERE salary_min BETWEEN 6 AND 10
ORDER BY salary_min;

-- 10. IN with a category filter.
SELECT c.title, cc.name AS category
FROM careers c JOIN career_categories cc ON cc.category_id = c.category_id
WHERE cc.name IN ('Technology', 'Medical', 'Design')
ORDER BY cc.name, c.title;

-- 11. LIKE search (the API also offers FULLTEXT search).
SELECT title FROM careers WHERE title LIKE '%Engineer%' ORDER BY title;

-- 12. DISTINCT growth values in the catalogue.
SELECT DISTINCT growth FROM careers ORDER BY growth;

-- 13. LIMIT + OFFSET pagination used by the career explorer.
SELECT title, salary_max FROM careers ORDER BY title LIMIT 10 OFFSET 20;

-- 14. COUNT, AVG, MIN, MAX, SUM in one aggregate row.
SELECT COUNT(*) AS total_careers,
       ROUND(AVG(salary_min), 2) AS avg_starting_salary,
       MIN(salary_min) AS lowest_start,
       MAX(salary_max) AS highest_band,
       SUM(minimum_marks) AS marks_sum
FROM careers;

-- 15. GROUP BY with COUNT and AVG per category.
SELECT cc.name AS category, COUNT(*) AS careers,
       ROUND(AVG(c.salary_min), 2) AS avg_start, MAX(c.salary_max) AS top_band
FROM careers c
JOIN career_categories cc ON cc.category_id = c.category_id
GROUP BY cc.name
ORDER BY careers DESC;

-- 16. HAVING filters aggregated groups.
SELECT cc.name AS category, COUNT(*) AS careers
FROM careers c
JOIN career_categories cc ON cc.category_id = c.category_id
GROUP BY cc.name
HAVING COUNT(*) >= 5
ORDER BY careers DESC;

-- 17. GROUP BY ... WITH ROLLUP adds a grand total row.
SELECT COALESCE(cc.name, 'ALL CATEGORIES') AS category,
       COUNT(*) AS careers
FROM careers c
JOIN career_categories cc ON cc.category_id = c.category_id
GROUP BY cc.name WITH ROLLUP;

-- 18. Budget aggregation using SUM + CASE (application budget maths).
SELECT bp.plan_name,
       SUM(CASE WHEN bi.item_type = 'tuition' THEN bi.amount ELSE 0 END) AS tuition,
       SUM(CASE WHEN bi.item_type = 'hostel' THEN bi.amount ELSE 0 END) AS hostel,
       SUM(CASE WHEN bi.item_type = 'scholarship' THEN bi.amount ELSE 0 END) AS assistance,
       SUM(bi.amount) AS raw_total
FROM budget_plans bp
JOIN budget_items bi ON bi.plan_id = bp.plan_id
WHERE bp.user_id = 1
GROUP BY bp.plan_id, bp.plan_name;

-- ============================ JOINS ==================================
-- 19. INNER JOIN: careers with their categories.
SELECT c.title, cc.name AS category
FROM careers c
INNER JOIN career_categories cc ON cc.category_id = c.category_id
ORDER BY c.title LIMIT 10;

-- 20. INNER JOIN across three tables: careers and their core skills.
SELECT c.title, s.name AS skill, ck.importance
FROM careers c
JOIN career_skills ck ON ck.career_id = c.career_id
JOIN skills s ON s.skill_id = ck.skill_id
WHERE c.slug = 'ai-engineer'
ORDER BY ck.importance, s.name;

-- 21. LEFT JOIN keeps careers that have no roadmap.
SELECT c.title, rm.roadmap_id
FROM careers c
LEFT JOIN roadmaps rm ON rm.career_id = c.career_id
WHERE rm.roadmap_id IS NULL;

-- 22. RIGHT JOIN keeps categories even if no career references them.
SELECT cc.name AS category, c.title
FROM careers c
RIGHT JOIN career_categories cc ON cc.category_id = c.category_id
WHERE c.career_id IS NULL;

-- 23. CROSS JOIN produces every category/stream combination (bounded).
SELECT cc.name AS category, s.name AS stream
FROM career_categories cc
CROSS JOIN streams s
ORDER BY cc.name, s.name
LIMIT 12;

-- 24. SELF JOIN: related career pairs.
SELECT c1.title AS career, c2.title AS related_career
FROM career_related cr
JOIN careers c1 ON c1.career_id = cr.career_id
JOIN careers c2 ON c2.career_id = cr.related_career_id
ORDER BY c1.title
LIMIT 15;

-- 25. Self join to find the highest-paid career in each category.
SELECT c.title, c.salary_max, cc.name AS category
FROM careers c
JOIN career_categories cc ON cc.category_id = c.category_id
WHERE c.salary_max = (
  SELECT MAX(c2.salary_max) FROM careers c2 WHERE c2.category_id = c.category_id
)
ORDER BY cc.name;

-- 26. FULL OUTER JOIN emulation with UNION: careers without exams plus
--     exams not linked to any career.
SELECT c.title AS career, NULL AS exam
FROM careers c
LEFT JOIN career_exams ce ON ce.career_id = c.career_id
WHERE ce.exam_id IS NULL
UNION
SELECT NULL, e.name
FROM career_exams ce
RIGHT JOIN entrance_exams e ON e.exam_id = ce.exam_id
WHERE ce.career_id IS NULL;

-- ========================= SUBQUERIES ===============================
-- 27. Single-row subquery: careers above the overall average start salary.
SELECT title, salary_min
FROM careers
WHERE salary_min > (SELECT AVG(salary_min) FROM careers)
ORDER BY salary_min DESC;

-- 28. Multi-row subquery: categories that contain at least five careers.
SELECT name FROM career_categories
WHERE category_id IN (
  SELECT category_id FROM careers GROUP BY category_id HAVING COUNT(*) >= 5
)
ORDER BY name;

-- 29. Correlated subquery: careers paying above their own category average.
SELECT c.title, cc.name AS category, c.salary_min
FROM careers c
JOIN career_categories cc ON cc.category_id = c.category_id
WHERE c.salary_min > (
  SELECT AVG(c2.salary_min) FROM careers c2 WHERE c2.category_id = c.category_id
)
ORDER BY cc.name, c.salary_min DESC;

-- 30. EXISTS: students who have submitted at least one assessment.
SELECT u.full_name, u.email
FROM users u
WHERE EXISTS (
  SELECT 1 FROM assessments a WHERE a.user_id = u.user_id
);

-- 31. NOT EXISTS: careers that have never been saved by any user.
SELECT c.title
FROM careers c
WHERE NOT EXISTS (
  SELECT 1 FROM saved_careers sc WHERE sc.career_id = c.career_id
)
ORDER BY c.title LIMIT 10;

-- 32. Subquery in the SELECT list: saved count per career.
SELECT c.title,
       (SELECT COUNT(*) FROM saved_careers sc WHERE sc.career_id = c.career_id) AS saved_by
FROM careers c
WHERE c.slug IN ('ai-engineer', 'software-engineer', 'doctor')
ORDER BY saved_by DESC;

-- ============================ VIEWS ==================================
-- 33. Career catalogue view with aggregated skills/exams.
SELECT title, category, core_skills, exams, step_count
FROM v_career_details
WHERE category = 'Technology'
ORDER BY title LIMIT 8;

-- 34. Recommendation history view for one user.
SELECT assessment_id, career_title, match_score, score_band, submitted_at
FROM v_career_recommendation_summary
WHERE user_id = 1
ORDER BY assessment_id DESC, rank_no;

-- 35. Roadmap progress view (real completion percentages).
SELECT career_title, completed_steps, total_steps, completion_pct
FROM v_user_roadmap_progress
WHERE user_id = 1 AND completed_steps > 0;

-- 36. College/course view with linked entrance exams.
SELECT college_name, city, course_name, annual_fee, exams
FROM v_college_course_details
WHERE state = 'Maharashtra'
ORDER BY college_name, course_name;

-- 37. Scholarship view filtered by level and stream.
SELECT name, provider, category, amount, is_verified
FROM v_scholarship_details
WHERE education_level = 'UG' AND stream IN ('PCM', 'All')
ORDER BY is_verified DESC, amount DESC;

-- 38. Budget summary view (matches the planner UI).
SELECT plan_name, duration_years, annual_cost, total_course_cost,
       total_assistance, remaining_expense
FROM v_budget_summary
WHERE user_id = 1;

-- 39. Administrative statistics view.
SELECT * FROM v_admin_statistics;

-- ========================= FUNCTIONS ================================
-- 40. Deterministic stored functions.
SELECT fn_roadmap_completion_pct(2, 5) AS progress_pct,
       fn_remaining_budget(1248000, 200000) AS remaining,
       fn_score_band(93) AS excellent_band,
       fn_score_band(64) AS moderate_band;

-- 41. Function + aggregate: average completion across active roadmaps.
SELECT ROUND(AVG(fn_roadmap_completion_pct(completed_steps, total_steps)), 2) AS avg_pct
FROM v_user_roadmap_progress
WHERE user_id = 1;

-- ========================= PROCEDURES ===============================
-- 42. IN + OUT procedure.
SET @total = 0;
CALL sp_user_recommendation_history(1, @total);
SELECT @total AS recommendation_rows;

-- 43. INOUT procedure.
SET @summary = '';
CALL sp_roadmap_progress(1, @summary);
SELECT @summary;

-- 44. Two OUT parameters.
SET @avg = 0, @top = '';
CALL sp_assessment_summary(1, @avg, @top);
SELECT @avg, @top;

-- 45. Budget procedure using the remaining-budget function.
SET @annual = 0, @total_cost = 0, @aid = 0, @remaining = 0;
CALL sp_total_education_budget(1, @annual, @total_cost, @aid, @remaining);
SELECT @annual, @total_cost, @aid, @remaining;

-- 46. Cursor-based roadmap report.
CALL sp_roadmap_completion_report(1);

-- 47. Transactional progress toggle (restores the same state twice).
SET @pct = 0;
CALL sp_toggle_roadmap_step(1, 1, TRUE, @pct);
SELECT @pct AS completion_after_mark;
CALL sp_toggle_roadmap_step(1, 1, TRUE, @pct);
SELECT @pct AS completion_after_repeat;

-- ====================== TRIGGERS / AUDIT =============================
-- 48. Career update trigger writes an audit row (value restored afterwards).
SET @current_user_id = 2;
UPDATE careers SET minimum_marks = minimum_marks + 1 WHERE slug = 'doctor';
SELECT log_id, action, table_name, record_id, details
FROM audit_logs ORDER BY log_id DESC LIMIT 3;
UPDATE careers SET minimum_marks = minimum_marks - 1 WHERE slug = 'doctor';

-- 49. Trigger rejection demonstrations (run individually; both should fail):
-- INSERT INTO career_related (career_id, related_career_id) VALUES (1, 1);
-- INSERT INTO assessments (user_id, profile_snapshot) VALUES (999, JSON_OBJECT('x', 1));

-- ==================== WINDOW FUNCTIONS ==============================
-- 50. Rank recommendations within each assessment.
SELECT assessment_id, career_title, match_score,
       RANK() OVER (PARTITION BY assessment_id ORDER BY match_score DESC) AS score_rank
FROM v_career_recommendation_summary
ORDER BY assessment_id, score_rank;

-- 51. Category salary percentile using a window function.
SELECT title, category, salary_max,
       ROUND(PERCENT_RANK() OVER (PARTITION BY category ORDER BY salary_max) * 100, 1) AS pct_rank
FROM v_career_details
WHERE category IN ('Technology', 'Medical')
ORDER BY category, pct_rank DESC
LIMIT 12;

-- ======================= SET OPERATIONS =============================
-- 52. UNION removes duplicates between verified and demo scholarships.
SELECT provider FROM scholarships WHERE is_verified = TRUE
UNION
SELECT provider FROM scholarships WHERE is_verified = FALSE;

-- 53. UNION ALL keeps duplicates and adds a source column.
SELECT name, 'verified' AS source FROM scholarships WHERE is_verified = TRUE
UNION ALL
SELECT name, 'demo' FROM scholarships WHERE is_verified = FALSE
ORDER BY source, name;

-- =================== INDEX / PLAN DEMOS ============================
-- 54. EXPLAIN on an indexed category filter and a fulltext search.
EXPLAIN SELECT title FROM careers WHERE category_id = 2;
EXPLAIN SELECT title FROM careers
WHERE MATCH(title, description, qualifications) AGAINST ('design' IN NATURAL LANGUAGE MODE);

-- 55. EXPLAIN on the recommendation access path.
EXPLAIN SELECT career_id, match_score FROM recommendations
WHERE assessment_id = 1 ORDER BY match_score DESC;
