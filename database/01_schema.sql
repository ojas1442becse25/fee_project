-- =====================================================================
-- AVENZA Career Discovery Platform — MySQL 8 schema
-- Database: avenza_db
-- Execution order: 01_schema.sql -> 02_seed_data.sql -> 03_views.sql
--                  -> 04_functions.sql -> 05_procedures.sql
--                  -> 06_triggers.sql -> 07_indexes.sql
-- =====================================================================

DROP DATABASE IF EXISTS avenza_db;
CREATE DATABASE avenza_db
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;
USE avenza_db;

-- ---------------------------------------------------------------------
-- 1. Authentication and roles
-- ---------------------------------------------------------------------
CREATE TABLE roles (
  role_id   TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  role_name VARCHAR(30) NOT NULL,
  CONSTRAINT uq_roles_name UNIQUE (role_name)
) ENGINE = InnoDB;

CREATE TABLE users (
  user_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  full_name     VARCHAR(80)  NOT NULL,
  email         VARCHAR(190) NOT NULL,
  password_hash VARCHAR(255) NOT NULL,
  role_id       TINYINT UNSIGNED NOT NULL DEFAULT 1,
  is_active     BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_users_email UNIQUE (email),
  CONSTRAINT chk_users_name CHECK (CHAR_LENGTH(TRIM(full_name)) >= 2),
  CONSTRAINT fk_users_role FOREIGN KEY (role_id)
    REFERENCES roles (role_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB;

-- One-to-one: a user has at most one profile row.
CREATE TABLE user_profiles (
  user_id         INT UNSIGNED PRIMARY KEY,
  education_level ENUM('10th', '11th', '12th', 'College') NOT NULL,
  stream          ENUM('PCM', 'PCB', 'Commerce', 'Arts', 'Other') NOT NULL,
  marks           DECIMAL(5, 2) NOT NULL,
  career_goal     VARCHAR(40) NULL,
  entrance_exam   VARCHAR(40) NULL,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_profiles_marks CHECK (marks BETWEEN 0 AND 100),
  CONSTRAINT fk_profiles_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 2. Interests and strengths (many-to-many with users)
-- ---------------------------------------------------------------------
CREATE TABLE interests (
  interest_id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  CONSTRAINT uq_interests_name UNIQUE (name)
) ENGINE = InnoDB;

CREATE TABLE strengths (
  strength_id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(50) NOT NULL,
  CONSTRAINT uq_strengths_name UNIQUE (name)
) ENGINE = InnoDB;

CREATE TABLE user_interests (
  user_id     INT UNSIGNED NOT NULL,
  interest_id SMALLINT UNSIGNED NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, interest_id),
  CONSTRAINT fk_user_interests_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_user_interests_interest FOREIGN KEY (interest_id)
    REFERENCES interests (interest_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE user_strengths (
  user_id     INT UNSIGNED NOT NULL,
  strength_id SMALLINT UNSIGNED NOT NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, strength_id),
  CONSTRAINT fk_user_strengths_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_user_strengths_strength FOREIGN KEY (strength_id)
    REFERENCES strengths (strength_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- Priorities and work preferences selected in the assessment. Kept in their
-- own relation because they are multi-valued and belong to the scoring model,
-- not to a single profile column.
CREATE TABLE profile_preferences (
  user_id   INT UNSIGNED NOT NULL,
  pref_type ENUM('priority', 'work_preference') NOT NULL,
  pref_value VARCHAR(60) NOT NULL,
  PRIMARY KEY (user_id, pref_type, pref_value),
  CONSTRAINT fk_profile_preferences_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 3. Career catalogue
-- ---------------------------------------------------------------------
CREATE TABLE career_categories (
  category_id SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(60) NOT NULL,
  slug        VARCHAR(60) NOT NULL,
  description VARCHAR(255) NULL,
  CONSTRAINT uq_categories_name UNIQUE (name),
  CONSTRAINT uq_categories_slug UNIQUE (slug)
) ENGINE = InnoDB;

CREATE TABLE streams (
  stream_id TINYINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name      VARCHAR(20) NOT NULL,
  CONSTRAINT uq_streams_name UNIQUE (name)
) ENGINE = InnoDB;

CREATE TABLE careers (
  career_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  title         VARCHAR(100) NOT NULL,
  slug          VARCHAR(100) NOT NULL,
  category_id   SMALLINT UNSIGNED NOT NULL,
  description   TEXT NOT NULL,
  eligibility   TEXT NOT NULL,
  qualifications TEXT NOT NULL,
  minimum_marks TINYINT UNSIGNED NOT NULL DEFAULT 50,
  salary_min    DECIMAL(6, 2) NOT NULL,
  salary_max    DECIMAL(6, 2) NOT NULL,
  duration_years DECIMAL(3, 1) NOT NULL DEFAULT 4.0,
  growth        ENUM('Moderate', 'High', 'Very High') NOT NULL DEFAULT 'High',
  difficulty    ENUM('Low', 'Medium', 'High') NOT NULL DEFAULT 'Medium',
  is_demo       BOOLEAN NOT NULL DEFAULT TRUE,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT uq_careers_slug UNIQUE (slug),
  CONSTRAINT chk_careers_salary CHECK (salary_min >= 0 AND salary_max >= salary_min),
  CONSTRAINT chk_careers_marks CHECK (minimum_marks BETWEEN 0 AND 100),
  CONSTRAINT fk_careers_category FOREIGN KEY (category_id)
    REFERENCES career_categories (category_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB;

CREATE TABLE career_streams (
  career_id INT UNSIGNED NOT NULL,
  stream_id TINYINT UNSIGNED NOT NULL,
  PRIMARY KEY (career_id, stream_id),
  CONSTRAINT fk_career_streams_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_career_streams_stream FOREIGN KEY (stream_id)
    REFERENCES streams (stream_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE skills (
  skill_id   SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name       VARCHAR(60) NOT NULL,
  skill_type ENUM('technical', 'soft', 'domain') NOT NULL DEFAULT 'technical',
  CONSTRAINT uq_skills_name UNIQUE (name)
) ENGINE = InnoDB;

CREATE TABLE career_skills (
  career_id INT UNSIGNED NOT NULL,
  skill_id  SMALLINT UNSIGNED NOT NULL,
  importance ENUM('core', 'supporting') NOT NULL DEFAULT 'core',
  PRIMARY KEY (career_id, skill_id),
  CONSTRAINT fk_career_skills_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_career_skills_skill FOREIGN KEY (skill_id)
    REFERENCES skills (skill_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE career_interests (
  career_id   INT UNSIGNED NOT NULL,
  interest_id SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (career_id, interest_id),
  CONSTRAINT fk_career_interests_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_career_interests_interest FOREIGN KEY (interest_id)
    REFERENCES interests (interest_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- Self-referencing many-to-many: "related careers".
CREATE TABLE career_related (
  career_id         INT UNSIGNED NOT NULL,
  related_career_id INT UNSIGNED NOT NULL,
  PRIMARY KEY (career_id, related_career_id),
  CONSTRAINT fk_career_related_source FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_career_related_target FOREIGN KEY (related_career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE user_skills (
  user_id  INT UNSIGNED NOT NULL,
  skill_id SMALLINT UNSIGNED NOT NULL,
  level    ENUM('beginner', 'intermediate', 'advanced') NOT NULL DEFAULT 'beginner',
  PRIMARY KEY (user_id, skill_id),
  CONSTRAINT fk_user_skills_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_user_skills_skill FOREIGN KEY (skill_id)
    REFERENCES skills (skill_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE saved_careers (
  user_id    INT UNSIGNED NOT NULL,
  career_id  INT UNSIGNED NOT NULL,
  personal_reason VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, career_id),
  CONSTRAINT fk_saved_careers_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_saved_careers_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 4. Learning roadmaps and per-user progress
-- ---------------------------------------------------------------------
CREATE TABLE roadmaps (
  roadmap_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  career_id   INT UNSIGNED NOT NULL,
  title       VARCHAR(120) NOT NULL,
  description VARCHAR(400) NULL,
  CONSTRAINT uq_roadmaps_career UNIQUE (career_id),
  CONSTRAINT fk_roadmaps_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE roadmap_steps (
  step_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  roadmap_id    INT UNSIGNED NOT NULL,
  step_no       TINYINT UNSIGNED NOT NULL,
  title         VARCHAR(120) NOT NULL,
  description   TEXT NOT NULL,
  resource      VARCHAR(255) NULL,
  activity      VARCHAR(255) NULL,
  duration_weeks TINYINT UNSIGNED NOT NULL DEFAULT 4,
  CONSTRAINT uq_roadmap_steps_order UNIQUE (roadmap_id, step_no),
  CONSTRAINT chk_roadmap_steps_no CHECK (step_no >= 1),
  CONSTRAINT chk_roadmap_steps_weeks CHECK (duration_weeks BETWEEN 1 AND 104),
  CONSTRAINT fk_roadmap_steps_roadmap FOREIGN KEY (roadmap_id)
    REFERENCES roadmaps (roadmap_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE user_roadmap_progress (
  user_id      INT UNSIGNED NOT NULL,
  step_id      INT UNSIGNED NOT NULL,
  completed_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, step_id),
  CONSTRAINT fk_progress_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_progress_step FOREIGN KEY (step_id)
    REFERENCES roadmap_steps (step_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 5. Assessments, answers and stored recommendations
-- ---------------------------------------------------------------------
CREATE TABLE assessments (
  assessment_id   INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id         INT UNSIGNED NOT NULL,
  engine_version  VARCHAR(20) NOT NULL DEFAULT 'rule-v2',
  source          ENUM('assessment', 'import') NOT NULL DEFAULT 'assessment',
  profile_snapshot JSON NOT NULL,
  submitted_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_assessments_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE assessment_answers (
  answer_id     INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assessment_id INT UNSIGNED NOT NULL,
  question_key  VARCHAR(40) NOT NULL,
  answer_value  VARCHAR(100) NOT NULL,
  CONSTRAINT uq_answers_unique UNIQUE (assessment_id, question_key, answer_value),
  CONSTRAINT fk_answers_assessment FOREIGN KEY (assessment_id)
    REFERENCES assessments (assessment_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE recommendations (
  recommendation_id INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  assessment_id     INT UNSIGNED NOT NULL,
  career_id         INT UNSIGNED NOT NULL,
  rank_no           SMALLINT UNSIGNED NOT NULL,
  match_score       DECIMAL(5, 2) NOT NULL,
  factor_stream     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  factor_interests  TINYINT UNSIGNED NOT NULL DEFAULT 0,
  factor_skills     TINYINT UNSIGNED NOT NULL DEFAULT 0,
  factor_goal       TINYINT UNSIGNED NOT NULL DEFAULT 0,
  factor_marks      TINYINT UNSIGNED NOT NULL DEFAULT 0,
  explanation       VARCHAR(500) NULL,
  created_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT uq_recommendations_career UNIQUE (assessment_id, career_id),
  CONSTRAINT uq_recommendations_rank UNIQUE (assessment_id, rank_no),
  CONSTRAINT chk_recommendations_score CHECK (match_score BETWEEN 0 AND 100),
  CONSTRAINT fk_recommendations_assessment FOREIGN KEY (assessment_id)
    REFERENCES assessments (assessment_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_recommendations_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 6. Colleges, courses, entrance exams
-- ---------------------------------------------------------------------
CREATE TABLE colleges (
  college_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name             VARCHAR(150) NOT NULL,
  state            VARCHAR(60) NOT NULL,
  city             VARCHAR(60) NOT NULL,
  institution_type ENUM('Government', 'Private', 'Deemed', 'Autonomous') NOT NULL,
  fee_min          DECIMAL(10, 2) NULL,
  fee_max          DECIMAL(10, 2) NULL,
  website          VARCHAR(200) NULL,
  is_demo          BOOLEAN NOT NULL DEFAULT TRUE,
  notes            VARCHAR(400) NULL,
  CONSTRAINT uq_colleges_name_city UNIQUE (name, city),
  CONSTRAINT chk_colleges_fee CHECK (
    fee_min IS NULL OR fee_max IS NULL OR fee_max >= fee_min
  )
) ENGINE = InnoDB;

CREATE TABLE courses (
  course_id     SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name          VARCHAR(120) NOT NULL,
  level         ENUM('UG', 'PG', 'Diploma', 'Doctoral') NOT NULL,
  duration_years DECIMAL(3, 1) NOT NULL DEFAULT 3.0,
  CONSTRAINT uq_courses_name UNIQUE (name)
) ENGINE = InnoDB;

CREATE TABLE college_courses (
  college_id INT UNSIGNED NOT NULL,
  course_id  SMALLINT UNSIGNED NOT NULL,
  annual_fee DECIMAL(10, 2) NULL,
  seats      SMALLINT UNSIGNED NULL,
  PRIMARY KEY (college_id, course_id),
  CONSTRAINT fk_college_courses_college FOREIGN KEY (college_id)
    REFERENCES colleges (college_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_college_courses_course FOREIGN KEY (course_id)
    REFERENCES courses (course_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE entrance_exams (
  exam_id     SMALLINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name        VARCHAR(40) NOT NULL,
  full_name   VARCHAR(160) NOT NULL,
  website     VARCHAR(200) NULL,
  eligibility VARCHAR(400) NOT NULL,
  description VARCHAR(400) NOT NULL,
  CONSTRAINT uq_entrance_exams_name UNIQUE (name)
) ENGINE = InnoDB;

CREATE TABLE career_exams (
  career_id INT UNSIGNED NOT NULL,
  exam_id   SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (career_id, exam_id),
  CONSTRAINT fk_career_exams_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_career_exams_exam FOREIGN KEY (exam_id)
    REFERENCES entrance_exams (exam_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE career_courses (
  career_id INT UNSIGNED NOT NULL,
  course_id SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (career_id, course_id),
  CONSTRAINT fk_career_courses_career FOREIGN KEY (career_id)
    REFERENCES careers (career_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_career_courses_course FOREIGN KEY (course_id)
    REFERENCES courses (course_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE college_course_exams (
  college_id INT UNSIGNED NOT NULL,
  course_id  SMALLINT UNSIGNED NOT NULL,
  exam_id    SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (college_id, course_id, exam_id),
  CONSTRAINT fk_cce_college_course FOREIGN KEY (college_id, course_id)
    REFERENCES college_courses (college_id, course_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_cce_exam FOREIGN KEY (exam_id)
    REFERENCES entrance_exams (exam_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 7. Scholarships and saved scholarships
-- ---------------------------------------------------------------------
CREATE TABLE scholarships (
  scholarship_id  INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  name            VARCHAR(160) NOT NULL,
  provider        VARCHAR(120) NOT NULL,
  category        ENUM('Merit', 'Need-based', 'Girls', 'Minority', 'Sports', 'Research', 'Demo') NOT NULL DEFAULT 'Demo',
  education_level ENUM('10th', '11th', '12th', 'UG', 'PG', 'Doctoral') NOT NULL,
  stream          ENUM('All', 'PCM', 'PCB', 'Commerce', 'Arts') NOT NULL DEFAULT 'All',
  eligibility     VARCHAR(400) NOT NULL,
  amount          DECIMAL(10, 2) NULL,
  is_verified     BOOLEAN NOT NULL DEFAULT FALSE,
  official_url    VARCHAR(200) NULL,
  notes           VARCHAR(400) NULL,
  CONSTRAINT uq_scholarships_name_provider UNIQUE (name, provider),
  CONSTRAINT chk_scholarships_amount CHECK (amount IS NULL OR amount >= 0)
) ENGINE = InnoDB;

CREATE TABLE scholarship_courses (
  scholarship_id INT UNSIGNED NOT NULL,
  course_id      SMALLINT UNSIGNED NOT NULL,
  PRIMARY KEY (scholarship_id, course_id),
  CONSTRAINT fk_scholarship_courses_scholarship FOREIGN KEY (scholarship_id)
    REFERENCES scholarships (scholarship_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_scholarship_courses_course FOREIGN KEY (course_id)
    REFERENCES courses (course_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE saved_scholarships (
  user_id        INT UNSIGNED NOT NULL,
  scholarship_id INT UNSIGNED NOT NULL,
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (user_id, scholarship_id),
  CONSTRAINT fk_saved_scholarships_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE,
  CONSTRAINT fk_saved_scholarships_scholarship FOREIGN KEY (scholarship_id)
    REFERENCES scholarships (scholarship_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 8. Education budget planner
-- ---------------------------------------------------------------------
CREATE TABLE budget_plans (
  plan_id       INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  user_id       INT UNSIGNED NOT NULL,
  plan_name     VARCHAR(120) NOT NULL,
  course_name   VARCHAR(120) NULL,
  duration_years DECIMAL(3, 1) NOT NULL,
  created_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT chk_budget_duration CHECK (duration_years BETWEEN 0.5 AND 10),
  CONSTRAINT fk_budget_plans_user FOREIGN KEY (user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

CREATE TABLE budget_items (
  item_id    INT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  plan_id    INT UNSIGNED NOT NULL,
  item_type  ENUM('tuition', 'hostel', 'travel', 'books', 'living', 'other', 'scholarship') NOT NULL,
  amount     DECIMAL(10, 2) NOT NULL,
  frequency  ENUM('annual', 'monthly', 'one_time') NOT NULL DEFAULT 'annual',
  note       VARCHAR(200) NULL,
  CONSTRAINT chk_budget_items_amount CHECK (amount >= 0),
  CONSTRAINT fk_budget_items_plan FOREIGN KEY (plan_id)
    REFERENCES budget_plans (plan_id) ON UPDATE CASCADE ON DELETE CASCADE
) ENGINE = InnoDB;

-- ---------------------------------------------------------------------
-- 9. Audit log
-- ---------------------------------------------------------------------
CREATE TABLE audit_logs (
  log_id       BIGINT UNSIGNED AUTO_INCREMENT PRIMARY KEY,
  actor_user_id INT UNSIGNED NULL,
  action       VARCHAR(40) NOT NULL,
  table_name   VARCHAR(64) NOT NULL,
  record_id    VARCHAR(64) NOT NULL,
  details      JSON NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT fk_audit_logs_actor FOREIGN KEY (actor_user_id)
    REFERENCES users (user_id) ON UPDATE CASCADE ON DELETE SET NULL
) ENGINE = InnoDB;
