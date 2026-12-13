-- =====================================================================
-- AVENZA indexes and execution-plan demonstrations
-- This script is safe to re-run: indexes are created only when missing.
-- =====================================================================
USE avenza_db;

DROP PROCEDURE IF EXISTS sp_add_index;

DELIMITER $$
CREATE PROCEDURE sp_add_index (
  IN p_table VARCHAR(64),
  IN p_index VARCHAR(64),
  IN p_ddl TEXT
)
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.statistics
     WHERE table_schema = DATABASE()
       AND table_name = p_table
       AND index_name = p_index
  ) THEN
    SET @ddl = p_ddl;
    PREPARE stmt FROM @ddl;
    EXECUTE stmt;
    DEALLOCATE PREPARE stmt;
  END IF;
END$$
DELIMITER ;

-- Secondary indexes for real application access paths.
-- PRIMARY KEY / UNIQUE indexes already cover users.email, careers.slug,
-- role names, category names, roadmap step ordering and composite junctions.
CALL sp_add_index('users', 'idx_users_role', 'CREATE INDEX idx_users_role ON users (role_id)');

CALL sp_add_index('careers', 'idx_careers_category', 'CREATE INDEX idx_careers_category ON careers (category_id)');
CALL sp_add_index('careers', 'ft_careers_search', 'CREATE FULLTEXT INDEX ft_careers_search ON careers (title, description, qualifications)');

CALL sp_add_index('assessments', 'idx_assessments_user', 'CREATE INDEX idx_assessments_user ON assessments (user_id, submitted_at DESC)');
CALL sp_add_index('recommendations', 'idx_recommendations_career', 'CREATE INDEX idx_recommendations_career ON recommendations (career_id)');

CALL sp_add_index('saved_careers', 'idx_saved_careers_career', 'CREATE INDEX idx_saved_careers_career ON saved_careers (career_id)');
CALL sp_add_index('assessment_answers', 'idx_answers_question', 'CREATE INDEX idx_answers_question ON assessment_answers (assessment_id, question_key)');

CALL sp_add_index('colleges', 'idx_colleges_location', 'CREATE INDEX idx_colleges_location ON colleges (state, city)');
CALL sp_add_index('scholarships', 'idx_scholarships_filters', 'CREATE INDEX idx_scholarships_filters ON scholarships (education_level, stream, category)');

CALL sp_add_index('budget_items', 'idx_budget_items_plan', 'CREATE INDEX idx_budget_items_plan ON budget_items (plan_id)');
CALL sp_add_index('audit_logs', 'idx_audit_logs_created', 'CREATE INDEX idx_audit_logs_created ON audit_logs (created_at)');

DROP PROCEDURE sp_add_index;

-- =====================================================================
-- EXPLAIN demonstrations
-- =====================================================================
EXPLAIN SELECT career_id, title FROM careers WHERE category_id = 2;

EXPLAIN SELECT c.title
FROM careers c
JOIN career_skills ck ON ck.career_id = c.career_id
JOIN skills s ON s.skill_id = ck.skill_id
WHERE s.name = 'Programming';

EXPLAIN SELECT assessment_id, submitted_at
FROM assessments WHERE user_id = 1 ORDER BY submitted_at DESC;

EXPLAIN SELECT assessment_id, career_id, match_score
FROM recommendations WHERE assessment_id = 1 ORDER BY match_score DESC;

EXPLAIN SELECT c.title, MATCH(c.title, c.description, c.qualifications)
       AGAINST ('design' IN NATURAL LANGUAGE MODE) AS relevance
FROM careers c
WHERE MATCH(c.title, c.description, c.qualifications)
      AGAINST ('design' IN NATURAL LANGUAGE MODE);

-- Compare the fulltext plan with a naive LIKE scan.
EXPLAIN SELECT title FROM careers WHERE title LIKE '%Engineer%';
