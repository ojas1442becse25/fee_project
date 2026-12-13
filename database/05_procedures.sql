-- =====================================================================
-- AVENZA stored procedures (IN / OUT / INOUT, cursor, handlers)
-- =====================================================================
USE avenza_db;

DROP PROCEDURE IF EXISTS sp_user_recommendation_history;
DROP PROCEDURE IF EXISTS sp_careers_by_category;
DROP PROCEDURE IF EXISTS sp_roadmap_progress;
DROP PROCEDURE IF EXISTS sp_assessment_summary;
DROP PROCEDURE IF EXISTS sp_total_education_budget;
DROP PROCEDURE IF EXISTS sp_roadmap_completion_report;
DROP PROCEDURE IF EXISTS sp_toggle_roadmap_step;

DELIMITER $$

-- IN + OUT: list a user's stored recommendation history and return the count.
CREATE PROCEDURE sp_user_recommendation_history (
  IN p_user_id INT,
  OUT p_total INT
)
BEGIN
  SELECT assessment_id, submitted_at, rank_no, career_title, category,
         match_score, fn_score_band(match_score) AS score_band, explanation
    FROM v_career_recommendation_summary
   WHERE user_id = p_user_id
   ORDER BY submitted_at DESC, rank_no ASC;

  SELECT COUNT(*) INTO p_total
    FROM recommendations r
    JOIN assessments a ON a.assessment_id = r.assessment_id
   WHERE a.user_id = p_user_id;
END$$

-- IN: filter careers by category name (case-insensitive).
CREATE PROCEDURE sp_careers_by_category (
  IN p_category VARCHAR(60)
)
BEGIN
  SELECT career_id, title, category, minimum_marks, salary_min, salary_max,
         growth, step_count
    FROM v_career_details
   WHERE category LIKE CONCAT('%', p_category, '%')
   ORDER BY title;
END$$

-- IN + INOUT: append a human-readable roadmap summary to the caller variable.
CREATE PROCEDURE sp_roadmap_progress (
  IN p_user_id INT,
  INOUT p_summary VARCHAR(255)
)
BEGIN
  DECLARE v_careers INT DEFAULT 0;
  DECLARE v_avg_pct DECIMAL(5, 2) DEFAULT 0.00;

  SELECT COUNT(*), COALESCE(AVG(completion_pct), 0)
    INTO v_careers, v_avg_pct
    FROM v_user_roadmap_progress
   WHERE user_id = p_user_id AND completed_steps > 0;

  SET p_summary = CONCAT(
    'User ', p_user_id, ': ', v_careers,
    ' roadmap(s) in progress, average completion ',
    FORMAT(v_avg_pct, 1), '%'
  );
END$$

-- IN + OUT + OUT: aggregate one assessment.
CREATE PROCEDURE sp_assessment_summary (
  IN p_assessment_id INT,
  OUT p_average_score DECIMAL(5, 2),
  OUT p_top_career VARCHAR(100)
)
BEGIN
  SELECT ROUND(AVG(match_score), 2)
    INTO p_average_score
    FROM recommendations
   WHERE assessment_id = p_assessment_id;

  SELECT c.title INTO p_top_career
    FROM recommendations r
    JOIN careers c ON c.career_id = r.career_id
   WHERE r.assessment_id = p_assessment_id
   ORDER BY r.rank_no
   LIMIT 1;

  SET p_average_score = COALESCE(p_average_score, 0);
END$$

-- IN + OUTs: total education budget using SQL aggregation + stored function.
CREATE PROCEDURE sp_total_education_budget (
  IN p_plan_id INT,
  OUT p_annual_cost DECIMAL(12, 2),
  OUT p_total_cost DECIMAL(12, 2),
  OUT p_assistance DECIMAL(12, 2),
  OUT p_remaining DECIMAL(12, 2)
)
BEGIN
  SELECT annual_cost, total_course_cost, total_assistance
    INTO p_annual_cost, p_total_cost, p_assistance
    FROM v_budget_summary
   WHERE plan_id = p_plan_id;

  SET p_annual_cost = COALESCE(p_annual_cost, 0);
  SET p_total_cost = COALESCE(p_total_cost, 0);
  SET p_assistance = COALESCE(p_assistance, 0);
  SET p_remaining = fn_remaining_budget(p_total_cost, p_assistance);
END$$

-- Cursor + loop + CONTINUE HANDLER: sequential roadmap progress report.
CREATE PROCEDURE sp_roadmap_completion_report (
  IN p_user_id INT
)
BEGIN
  DECLARE v_done INT DEFAULT 0;
  DECLARE v_slug VARCHAR(100);
  DECLARE v_title VARCHAR(100);
  DECLARE v_total INT;
  DECLARE v_completed INT;

  DECLARE progress_cursor CURSOR FOR
    SELECT career_slug, career_title, total_steps, completed_steps
      FROM v_user_roadmap_progress
     WHERE user_id = p_user_id
     ORDER BY career_title;

  DECLARE CONTINUE HANDLER FOR NOT FOUND SET v_done = 1;

  DROP TEMPORARY TABLE IF EXISTS tmp_roadmap_report;
  CREATE TEMPORARY TABLE tmp_roadmap_report (
    seq INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
    career_slug VARCHAR(100) NOT NULL,
    career_title VARCHAR(100) NOT NULL,
    completed_steps INT NOT NULL,
    total_steps INT NOT NULL,
    completion_pct DECIMAL(5, 2) NOT NULL
  );

  OPEN progress_cursor;

  read_loop: LOOP
    FETCH progress_cursor INTO v_slug, v_title, v_total, v_completed;
    IF v_done = 1 THEN
      LEAVE read_loop;
    END IF;
    INSERT INTO tmp_roadmap_report
      (career_slug, career_title, completed_steps, total_steps, completion_pct)
    VALUES
      (v_slug, v_title, v_completed, v_total,
       fn_roadmap_completion_pct(v_completed, v_total));
  END LOOP;

  CLOSE progress_cursor;

  SELECT * FROM tmp_roadmap_report ORDER BY seq;
END$$

-- Transactional toggle used by the API for roadmap progress.
CREATE PROCEDURE sp_toggle_roadmap_step (
  IN p_user_id INT,
  IN p_step_id INT,
  IN p_completed BOOLEAN,
  OUT p_completion DECIMAL(5, 2)
)
BEGIN
  DECLARE v_roadmap_id INT;

  SELECT roadmap_id INTO v_roadmap_id
    FROM roadmap_steps WHERE step_id = p_step_id;

  IF v_roadmap_id IS NULL THEN
    SIGNAL SQLSTATE '45000' SET MESSAGE_TEXT = 'Roadmap step does not exist.';
  END IF;

  START TRANSACTION;

  IF p_completed THEN
    INSERT INTO user_roadmap_progress (user_id, step_id)
    VALUES (p_user_id, p_step_id)
    ON DUPLICATE KEY UPDATE completed_at = CURRENT_TIMESTAMP;
  ELSE
    DELETE FROM user_roadmap_progress
     WHERE user_id = p_user_id AND step_id = p_step_id;
  END IF;

  COMMIT;

  SELECT COALESCE(MAX(completion_pct), 0) INTO p_completion
    FROM v_user_roadmap_progress
   WHERE user_id = p_user_id
     AND career_id = (SELECT career_id FROM roadmaps WHERE roadmap_id = v_roadmap_id);
END$$

DELIMITER ;

-- =====================================================================
-- Example CALL statements (safe to run after seeding)
-- =====================================================================
-- CALL sp_careers_by_category('Technology');
-- CALL sp_roadmap_completion_report(1);

SET @history_total = 0;
CALL sp_user_recommendation_history(1, @history_total);
SELECT @history_total AS stored_recommendations;

SET @summary = 'initial';
CALL sp_roadmap_progress(1, @summary);
SELECT @summary AS roadmap_summary;

SET @avg = 0, @top = '';
CALL sp_assessment_summary(1, @avg, @top);
SELECT @avg AS average_score, @top AS top_career;

SET @annual = 0, @total = 0, @aid = 0, @remaining = 0;
CALL sp_total_education_budget(1, @annual, @total, @aid, @remaining);
SELECT @annual AS annual_cost, @total AS total_cost,
       @aid AS assistance, @remaining AS remaining;

CALL sp_roadmap_completion_report(1);
