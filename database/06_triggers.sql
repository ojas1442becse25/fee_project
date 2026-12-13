-- =====================================================================
-- AVENZA triggers: auditing, cross-table business rules and SIGNAL errors
-- =====================================================================
USE avenza_db;

DROP TRIGGER IF EXISTS trg_careers_after_update;
DROP TRIGGER IF EXISTS trg_scholarships_after_verify;
DROP TRIGGER IF EXISTS trg_assessments_before_insert;
DROP TRIGGER IF EXISTS trg_progress_before_insert;
DROP TRIGGER IF EXISTS trg_career_related_before_insert;
DROP TRIGGER IF EXISTS trg_budget_items_before_insert;

DELIMITER $$

-- Audit every meaningful administrative change to a career record.
-- The API sets @current_user_id on the same pooled connection before an
-- admin update, so the audit row can identify the administrator.
CREATE TRIGGER trg_careers_after_update
AFTER UPDATE ON careers
FOR EACH ROW
BEGIN
  IF NOT (OLD.title <=> NEW.title
      AND OLD.category_id <=> NEW.category_id
      AND OLD.salary_min <=> NEW.salary_min
      AND OLD.salary_max <=> NEW.salary_max
      AND OLD.minimum_marks <=> NEW.minimum_marks
      AND OLD.growth <=> NEW.growth
      AND OLD.difficulty <=> NEW.difficulty) THEN
    INSERT INTO audit_logs (actor_user_id, action, table_name, record_id, details)
    VALUES (
      NULLIF(@current_user_id, 0),
      'UPDATE',
      'careers',
      NEW.career_id,
      JSON_OBJECT(
        'title', NEW.title,
        'old_title', OLD.title,
        'old_salary_min', OLD.salary_min,
        'new_salary_min', NEW.salary_min,
        'old_salary_max', OLD.salary_max,
        'new_salary_max', NEW.salary_max,
        'old_minimum_marks', OLD.minimum_marks,
        'new_minimum_marks', NEW.minimum_marks
      )
    );
  END IF;
END$$

-- Audit verification changes on scholarships (verified vs demonstration).
CREATE TRIGGER trg_scholarships_after_verify
AFTER UPDATE ON scholarships
FOR EACH ROW
BEGIN
  IF NOT (OLD.is_verified <=> NEW.is_verified) THEN
    INSERT INTO audit_logs (actor_user_id, action, table_name, record_id, details)
    VALUES (
      NULLIF(@current_user_id, 0),
      'VERIFY',
      'scholarships',
      NEW.scholarship_id,
      JSON_OBJECT('name', NEW.name, 'old_verified', OLD.is_verified, 'new_verified', NEW.is_verified)
    );
  END IF;
END$$

-- Cross-table rule: an assessment can only exist for a user who has a profile.
CREATE TRIGGER trg_assessments_before_insert
BEFORE INSERT ON assessments
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'An assessment requires a completed user profile.';
  END IF;
END$$

-- Cross-table rule: roadmap progress requires a profile too.
CREATE TRIGGER trg_progress_before_insert
BEFORE INSERT ON user_roadmap_progress
FOR EACH ROW
BEGIN
  IF NOT EXISTS (SELECT 1 FROM user_profiles WHERE user_id = NEW.user_id) THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'Roadmap progress requires a completed user profile.';
  END IF;
END$$

-- Replaces the self-referencing CHECK constraint (MySQL does not allow a
-- CHECK on a column used by a cascading foreign key).
CREATE TRIGGER trg_career_related_before_insert
BEFORE INSERT ON career_related
FOR EACH ROW
BEGIN
  IF NEW.career_id = NEW.related_career_id THEN
    SIGNAL SQLSTATE '45000'
      SET MESSAGE_TEXT = 'A career cannot be related to itself.';
  END IF;
END$$

-- Cross-row rule: recurring scholarship assistance may not exceed the
-- annual planned costs already entered for the same budget plan.
CREATE TRIGGER trg_budget_items_before_insert
BEFORE INSERT ON budget_items
FOR EACH ROW
BEGIN
  DECLARE v_existing_costs DECIMAL(12, 2) DEFAULT 0;

  IF NEW.item_type = 'scholarship' AND NEW.frequency <> 'one_time' THEN
    SELECT COALESCE(SUM(amount), 0) INTO v_existing_costs
      FROM budget_items
     WHERE plan_id = NEW.plan_id
       AND item_type <> 'scholarship'
       AND frequency <> 'one_time';

    IF v_existing_costs > 0 AND NEW.amount > v_existing_costs THEN
      SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Recurring scholarship assistance cannot exceed annual planned costs.';
    END IF;
  END IF;
END$$

DELIMITER ;

-- =====================================================================
-- Trigger demonstrations
-- =====================================================================
SET @current_user_id = 2;
UPDATE careers SET salary_max = salary_max + 1 WHERE slug = 'software-engineer';
SELECT log_id, actor_user_id, action, table_name, record_id, details, created_at
  FROM audit_logs ORDER BY log_id DESC LIMIT 1;
UPDATE careers SET salary_max = salary_max - 1 WHERE slug = 'software-engineer';

-- SIGNAL demonstration (uncomment to run individually; each statement should fail):
-- INSERT INTO career_related (career_id, related_career_id) VALUES (1, 1);
-- INSERT INTO assessments (user_id, profile_snapshot) VALUES (999, JSON_OBJECT('x', 1));
-- INSERT INTO budget_items (plan_id, item_type, amount, frequency)
--   VALUES (1, 'scholarship', 9999999, 'annual');
