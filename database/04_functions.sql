-- =====================================================================
-- AVENZA stored functions (deterministic calculations)
-- =====================================================================
USE avenza_db;

DROP FUNCTION IF EXISTS fn_roadmap_completion_pct;
DROP FUNCTION IF EXISTS fn_remaining_budget;
DROP FUNCTION IF EXISTS fn_score_band;

DELIMITER $$

-- Completion percentage from supplied counts. Guards division by zero and
-- caps the result between 0 and 100.
CREATE FUNCTION fn_roadmap_completion_pct (
  p_completed INT,
  p_total INT
) RETURNS DECIMAL(5, 2)
DETERMINISTIC
NO SQL
BEGIN
  IF p_total IS NULL OR p_total <= 0 THEN
    RETURN 0.00;
  END IF;
  RETURN LEAST(100.00, GREATEST(0.00, ROUND(p_completed / p_total * 100, 2)));
END$$

-- Remaining education budget after financial assistance. Never returns a
-- negative remaining amount.
CREATE FUNCTION fn_remaining_budget (
  p_total_cost DECIMAL(12, 2),
  p_assistance DECIMAL(12, 2)
) RETURNS DECIMAL(12, 2)
DETERMINISTIC
NO SQL
BEGIN
  RETURN GREATEST(0.00, COALESCE(p_total_cost, 0) - COALESCE(p_assistance, 0));
END$$

-- Classifies a 0-100 compatibility score into a readable band.
CREATE FUNCTION fn_score_band (
  p_score DECIMAL(5, 2)
) RETURNS VARCHAR(20)
DETERMINISTIC
NO SQL
BEGIN
  IF p_score IS NULL THEN
    RETURN 'Unscored';
  ELSEIF p_score >= 85 THEN
    RETURN 'Excellent';
  ELSEIF p_score >= 70 THEN
    RETURN 'Strong';
  ELSEIF p_score >= 50 THEN
    RETURN 'Moderate';
  ELSEIF p_score >= 30 THEN
    RETURN 'Exploratory';
  ELSE
    RETURN 'Low';
  END IF;
END$$

DELIMITER ;

-- Function demonstrations
SELECT fn_roadmap_completion_pct(2, 5) AS two_of_five,
       fn_roadmap_completion_pct(0, 0) AS safe_zero,
       fn_remaining_budget(1248000, 200000) AS remaining,
       fn_score_band(100) AS band_100,
       fn_score_band(72) AS band_72,
       fn_score_band(12) AS band_12;
