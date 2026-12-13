-- =====================================================================
-- AVENZA transaction & ACID demonstration
-- Run after 01..07. The success case commits, the failure case rolls back
-- automatically through an EXIT HANDLER.
-- =====================================================================
USE avenza_db;

-- ---------------------------------------------------------------------
-- A. Successful multi-table transaction (assessment + answers + recs)
-- ---------------------------------------------------------------------
START TRANSACTION;

INSERT INTO assessments (user_id, engine_version, source, profile_snapshot)
VALUES (3, 'rule-v2', 'assessment', JSON_OBJECT(
  'name', 'Second Student', 'class', '12th', 'stream', 'PCB', 'marks', 76,
  'careerGoal', 'Medical', 'entranceExam', 'NEET'
));

SET @demo_assessment = LAST_INSERT_ID();

INSERT INTO assessment_answers (assessment_id, question_key, answer_value) VALUES
  (@demo_assessment, 'stream', 'PCB'),
  (@demo_assessment, 'career_goal', 'Medical'),
  (@demo_assessment, 'interest', 'Medicine'),
  (@demo_assessment, 'interest', 'Biology');

INSERT INTO recommendations
  (assessment_id, career_id, rank_no, match_score,
   factor_stream, factor_interests, factor_skills, factor_goal, factor_marks, explanation)
VALUES
  (@demo_assessment, 24, 1, 78, 25, 15, 13, 15, 10, 'PCB stream and medical interests align with this pathway.'),
  (@demo_assessment, 25, 2, 72, 25, 12, 12, 13, 10, 'Biology and communication strengths fit dentistry.');

COMMIT;

SELECT a.assessment_id, a.user_id, COUNT(r.recommendation_id) AS recs
FROM assessments a
LEFT JOIN recommendations r ON r.assessment_id = a.assessment_id
WHERE a.assessment_id = @demo_assessment
GROUP BY a.assessment_id, a.user_id;

-- ---------------------------------------------------------------------
-- B. Deliberate failure: the second recommendation repeats rank 1,
--    violating uq_recommendations_rank. Everything rolls back.
-- ---------------------------------------------------------------------
DROP PROCEDURE IF EXISTS sp_demo_transaction_rollback;

DELIMITER $$
CREATE PROCEDURE sp_demo_transaction_rollback (OUT p_message VARCHAR(255))
BEGIN
  DECLARE EXIT HANDLER FOR SQLEXCEPTION
  BEGIN
    ROLLBACK;
    SET p_message = 'ROLLBACK: duplicate rank 1 prevented a partial assessment save.';
  END;

  START TRANSACTION;

  INSERT INTO assessments (user_id, engine_version, source, profile_snapshot)
  VALUES (3, 'rule-v2', 'assessment', JSON_OBJECT('stream', 'PCB', 'marks', 76));

  SET @failed_assessment = LAST_INSERT_ID();

  INSERT INTO recommendations
    (assessment_id, career_id, rank_no, match_score, factor_stream,
     factor_interests, factor_skills, factor_goal, factor_marks)
  VALUES (@failed_assessment, 24, 1, 78, 25, 15, 13, 15, 10);

  -- This statement raises a duplicate-key error on (assessment_id, rank_no).
  INSERT INTO recommendations
    (assessment_id, career_id, rank_no, match_score, factor_stream,
     factor_interests, factor_skills, factor_goal, factor_marks)
  VALUES (@failed_assessment, 25, 1, 72, 25, 12, 12, 13, 10);

  COMMIT;
  SET p_message = 'COMMIT: this line should never be reached.';
END$$
DELIMITER ;

SET @transaction_message = '';
CALL sp_demo_transaction_rollback(@transaction_message);
SELECT @transaction_message AS outcome;

-- The failed assessment must not exist (0 rows).
SELECT COUNT(*) AS orphaned_assessments
FROM assessments
WHERE user_id = 3 AND source = 'assessment'
  AND assessment_id <> @demo_assessment;

-- Raw equivalent for the viva (run manually with mysql --force):
-- START TRANSACTION;
-- INSERT INTO assessments (user_id, profile_snapshot) VALUES (3, JSON_OBJECT('x', 1));
-- INSERT INTO recommendations (assessment_id, career_id, rank_no, match_score)
--   VALUES (LAST_INSERT_ID(), 24, 1, 90);
-- INSERT INTO recommendations (assessment_id, career_id, rank_no, match_score)
--   VALUES (LAST_INSERT_ID(), 25, 1, 80);  -- duplicate rank -> error
-- ROLLBACK;
-- SELECT COUNT(*) FROM assessments WHERE user_id = 3;

-- ---------------------------------------------------------------------
-- C. SAVEPOINT demonstration
-- ---------------------------------------------------------------------
START TRANSACTION;
INSERT INTO saved_careers (user_id, career_id, personal_reason)
VALUES (3, 1, 'savepoint demo');

SAVEPOINT after_first_save;

INSERT INTO saved_careers (user_id, career_id, personal_reason)
VALUES (3, 2, 'savepoint demo 2');

ROLLBACK TO SAVEPOINT after_first_save;

-- Only the first save should survive once committed.
COMMIT;

SELECT career_id, personal_reason FROM saved_careers WHERE user_id = 3;

-- Clean up the demonstration rows so application seed data stays tidy.
DELETE FROM saved_careers WHERE user_id = 3 AND personal_reason LIKE 'savepoint demo%';
DELETE FROM assessments WHERE assessment_id = @demo_assessment;

-- ---------------------------------------------------------------------
-- D. ACID notes
-- ---------------------------------------------------------------------
-- Atomicity  : assessment + answers + recommendations commit or roll back
--              together (demonstrated above).
-- Consistency: FKs, CHECKs, UNIQUE keys and triggers reject invalid data.
-- Isolation  : InnoDB transactional tables; default REPEATABLE READ. Use
--              READ COMMITTED for dashboards if required.
-- Durability : COMMIT is written to the InnoDB redo log before success.
