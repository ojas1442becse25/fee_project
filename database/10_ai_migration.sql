-- =====================================================================
-- AVENZA Final Phase — Incremental MySQL Migration for Gemini AI Features
-- Non-destructive migration: preserves all existing tables and user data.
-- Execute cleanly against existing avenza_db without dropping the database.
-- =====================================================================

USE avenza_db;

-- ---------------------------------------------------------------------
-- 1. AI Career Counsellor Conversations & Messages
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_conversations (
  id          INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id     INT UNSIGNED NOT NULL,
  title       VARCHAR(160) NOT NULL DEFAULT 'New Career Consultation',
  career_slug VARCHAR(100) NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_ai_conv_title CHECK (CHAR_LENGTH(TRIM(title)) >= 1),
  CONSTRAINT fk_ai_conv_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_ai_conv_user_updated (user_id, updated_at DESC),
  INDEX idx_ai_conv_slug (career_slug)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS ai_messages (
  id              BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  conversation_id INT UNSIGNED NOT NULL,
  role            ENUM('user', 'assistant') NOT NULL,
  content         TEXT NOT NULL,
  model_used      VARCHAR(80) NULL,
  is_fallback     BOOLEAN NOT NULL DEFAULT FALSE,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_ai_msg_content CHECK (CHAR_LENGTH(TRIM(content)) >= 1),
  CONSTRAINT fk_ai_msg_conv FOREIGN KEY (conversation_id)
    REFERENCES ai_conversations (id) ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_ai_msg_conv_order (conversation_id, created_at ASC, id ASC)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 2. AI-Personalized Learning Roadmaps (Separate from Base Roadmaps)
-- ---------------------------------------------------------------------
CREATE TABLE IF NOT EXISTS ai_generated_roadmaps (
  id              INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  career_id       INT UNSIGNED NOT NULL,
  title           VARCHAR(160) NOT NULL,
  summary         TEXT NULL,
  weekly_hours    TINYINT UNSIGNED NULL,
  target_timeline VARCHAR(80) NULL,
  model_used      VARCHAR(80) NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT chk_ai_roadmap_title CHECK (CHAR_LENGTH(TRIM(title)) >= 3),
  CONSTRAINT chk_ai_roadmap_hours CHECK (weekly_hours IS NULL OR weekly_hours BETWEEN 1 AND 80),
  CONSTRAINT fk_ai_roadmap_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_ai_roadmap_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_ai_roadmap_user_created (user_id, created_at DESC),
  INDEX idx_ai_roadmap_career (career_id)
) ENGINE = InnoDB;

CREATE TABLE IF NOT EXISTS ai_roadmap_steps (
  id                 INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  roadmap_id         INT UNSIGNED NOT NULL,
  step_number        TINYINT UNSIGNED NOT NULL,
  title              VARCHAR(140) NOT NULL,
  objective          VARCHAR(300) NULL,
  description        TEXT NOT NULL,
  practical_activity VARCHAR(300) NULL,
  estimated_duration VARCHAR(80) NOT NULL DEFAULT '2 weeks',
  CONSTRAINT uq_ai_roadmap_step_order UNIQUE (roadmap_id, step_number),
  CONSTRAINT chk_ai_step_no CHECK (step_number >= 1),
  CONSTRAINT fk_ai_step_roadmap FOREIGN KEY (roadmap_id)
    REFERENCES ai_generated_roadmaps (id) ON UPDATE CASCADE ON DELETE CASCADE,
  INDEX idx_ai_step_roadmap (roadmap_id)
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 3. Views for AI History, Generated Roadmaps & Usage Aggregation
-- ---------------------------------------------------------------------
CREATE OR REPLACE VIEW v_ai_conversation_summary AS
SELECT
  ac.id AS conversation_id,
  ac.user_id,
  u.full_name AS user_name,
  ac.title,
  ac.career_slug,
  COUNT(am.id) AS message_count,
  SUM(CASE WHEN am.role = 'user' THEN 1 ELSE 0 END) AS user_messages,
  SUM(CASE WHEN am.role = 'assistant' THEN 1 ELSE 0 END) AS assistant_messages,
  MAX(am.model_used) AS last_model_used,
  ac.created_at,
  ac.updated_at
FROM ai_conversations ac
JOIN users u ON u.user_id = ac.user_id
LEFT JOIN ai_messages am ON am.conversation_id = ac.id
GROUP BY ac.id, ac.user_id, u.full_name, ac.title, ac.career_slug, ac.created_at, ac.updated_at;

CREATE OR REPLACE VIEW v_ai_generated_roadmap_summary AS
SELECT
  agr.id AS roadmap_id,
  agr.user_id,
  agr.career_id,
  c.slug AS career_slug,
  c.title AS career_title,
  cc.name AS category_name,
  agr.title,
  agr.weekly_hours,
  agr.target_timeline,
  agr.model_used,
  COUNT(ars.id) AS step_count,
  agr.created_at
FROM ai_generated_roadmaps agr
JOIN careers c ON c.career_id = agr.career_id
JOIN career_categories cc ON cc.category_id = c.category_id
LEFT JOIN ai_roadmap_steps ars ON ars.roadmap_id = agr.id
GROUP BY agr.id, agr.user_id, agr.career_id, c.slug, c.title, cc.name,
         agr.title, agr.weekly_hours, agr.target_timeline, agr.model_used, agr.created_at;

CREATE OR REPLACE VIEW v_ai_usage_statistics AS
SELECT
  (SELECT COUNT(*) FROM ai_conversations) AS total_conversations,
  (SELECT COUNT(*) FROM ai_messages) AS total_messages,
  (SELECT COUNT(*) FROM ai_messages WHERE role = 'assistant' AND is_fallback = FALSE) AS live_gemini_replies,
  (SELECT COUNT(*) FROM ai_messages WHERE role = 'assistant' AND is_fallback = TRUE) AS fallback_replies,
  (SELECT COUNT(*) FROM ai_generated_roadmaps) AS total_ai_roadmaps,
  (SELECT COUNT(*) FROM ai_roadmap_steps) AS total_ai_roadmap_steps;

-- ---------------------------------------------------------------------
-- 4. Reference SQL Queries (Academic / Viva Demonstration)
-- ---------------------------------------------------------------------
-- A. Display a user's AI conversation history ordered by latest activity:
-- SELECT conversation_id, title, message_count, last_model_used, updated_at
--   FROM v_ai_conversation_summary
--  WHERE user_id = ?
--  ORDER BY updated_at DESC;
--
-- B. Display all saved AI-generated roadmaps with steps for a user:
-- SELECT agr.id, c.title AS career_title, agr.title, ars.step_number,
--        ars.title AS step_title, ars.estimated_duration
--   FROM ai_generated_roadmaps agr
--   JOIN careers c ON c.career_id = agr.career_id
--   JOIN ai_roadmap_steps ars ON ars.roadmap_id = agr.id
--  WHERE agr.user_id = ?
--  ORDER BY agr.created_at DESC, ars.step_number ASC;
--
-- C. Aggregate AI usage by career category across generated roadmaps:
-- SELECT cc.name AS category, COUNT(agr.id) AS saved_roadmaps,
--        ROUND(AVG(agr.weekly_hours), 1) AS avg_weekly_hours
--   FROM career_categories cc
--   LEFT JOIN careers c ON c.category_id = cc.category_id
--   LEFT JOIN ai_generated_roadmaps agr ON agr.career_id = c.career_id
--  GROUP BY cc.category_id, cc.name
--  ORDER BY saved_roadmaps DESC, cc.name ASC;
