# AVENZA Database (MySQL 8)

This folder contains the complete relational layer for AVENZA: schema, seed
data, views, functions, procedures, triggers, indexes, a 55-query viva bank and
an ACID transaction demonstration.

> **Data honesty note:** every salary band, fee, eligibility threshold, exam
> link and scholarship amount in the seed is **illustrative sample data**
> created for this academic project. It is not verified against official
> institutions. The UI labels these records as illustrative/demo.

---

## 1. Requirements

- MySQL Server 8.0.16 or newer (CHECK constraints require 8.0.16+).
- A MySQL account that can `CREATE DATABASE` and `CREATE ROUTINE`.
- `utf8mb4` support (default in MySQL 8).

The backend reads its connection settings from `server/.env`:

```ini
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=avenza_db
DB_POOL_SIZE=10
```

---

## 2. Execution order

Run the scripts **in this exact order** from the project root:

| # | File | Purpose |
|---|------|---------|
| 1 | `01_schema.sql` | Drops/recreates `avenza_db` and creates all 37 tables |
| 2 | `02_seed_data.sql` | Inserts 60 careers, 300 roadmap steps, 20 colleges, 20 exams, 16 scholarships and 3 demo users |
| 3 | `03_views.sql` | 9 reporting/application views |
| 4 | `04_functions.sql` | 3 deterministic stored functions |
| 5 | `05_procedures.sql` | 7 application procedures (IN/OUT/INOUT, cursor, handler, transaction) |
| 6 | `06_triggers.sql` | 6 audit/business-rule triggers |
| 7 | `07_indexes.sql` | Secondary + FULLTEXT indexes and EXPLAIN demos |
| 8 | `08_viva_queries.sql` | 55 DBMS viva demonstrations (safe to re-run) |
| 9 | `09_transaction_demo.sql` | COMMIT / ROLLBACK / SAVEPOINT demonstration |

> **Warning:** `01_schema.sql` starts with `DROP DATABASE IF EXISTS avenza_db`.
> Re-running it erases all accounts, saved careers, assessments, budget plans
> and audit history, then recreates the seeded state.

### Windows (PowerShell)

```powershell
$mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$db = "D:\Fee project\database"

foreach ($f in @(
  "01_schema.sql", "02_seed_data.sql", "03_views.sql", "04_functions.sql",
  "05_procedures.sql", "06_triggers.sql", "07_indexes.sql",
  "08_viva_queries.sql", "09_transaction_demo.sql"
)) {
  Write-Host "Running $f"
  cmd /c "`"$mysql`" -u root -p --default-character-set=utf8mb4 < `"$db\$f`""
}
```

The `Using a password on the command line interface can be insecure` line is a
mysql client warning, not an error.

### macOS / Linux

```bash
for f in database/0*.sql; do
  echo "Running $f"
  mysql -u root -p --default-character-set=utf8mb4 < "$f"
done
```

### Verify

```bash
mysql -u root -p avenza_db -e "
  SELECT (SELECT COUNT(*) FROM careers) AS careers,
         (SELECT COUNT(*) FROM roadmap_steps) AS steps,
         (SELECT COUNT(*) FROM colleges) AS colleges,
         (SELECT COUNT(*) FROM entrance_exams) AS exams,
         (SELECT COUNT(*) FROM scholarships) AS scholarships;"
```

Expected: `60 | 300 | 20 | 20 | 16`.

---

## 3. Schema map (37 tables)

### Authentication and profile
`roles`, `users`, `user_profiles`, `interests`, `strengths`,
`user_interests`, `user_strengths`, `profile_preferences`.

### Career catalogue
`career_categories`, `streams`, `careers`, `career_streams`, `skills`,
`career_skills`, `career_interests`, `career_related` (self-reference),
`user_skills`, `saved_careers`.

### Roadmaps
`roadmaps`, `roadmap_steps`, `user_roadmap_progress`.

### Assessments and recommendations
`assessments`, `assessment_answers`, `recommendations`.

### Colleges, courses and exams
`colleges`, `courses`, `college_courses`, `entrance_exams`, `career_exams`,
`career_courses`, `college_course_exams`.

### Scholarships
`scholarships`, `scholarship_courses`, `saved_scholarships`.

### Budget planner and auditing
`budget_plans`, `budget_items`, `audit_logs`.

---

## 4. ER diagram

```mermaid
erDiagram
  ROLES ||--o{ USERS : assigns
  USERS ||--|| USER_PROFILES : has
  USERS ||--o{ USER_INTERESTS : selects
  INTERESTS ||--o{ USER_INTERESTS : chosen_in
  USERS ||--o{ USER_STRENGTHS : reports
  STRENGTHS ||--o{ USER_STRENGTHS : chosen_in
  USERS ||--o{ PROFILE_PREFERENCES : stores
  USERS ||--o{ USER_SKILLS : owns
  SKILLS ||--o{ USER_SKILLS : rated_in

  CAREER_CATEGORIES ||--o{ CAREERS : groups
  CAREERS ||--o{ CAREER_STREAMS : offered_for
  STREAMS ||--o{ CAREER_STREAMS : includes
  CAREERS ||--o{ CAREER_SKILLS : requires
  SKILLS ||--o{ CAREER_SKILLS : used_in
  CAREERS ||--o{ CAREER_INTERESTS : fits
  INTERESTS ||--o{ CAREER_INTERESTS : maps_to
  CAREERS ||--o{ CAREER_RELATED : source
  CAREERS ||--o{ CAREER_RELATED : target

  USERS ||--o{ SAVED_CAREERS : bookmarks
  CAREERS ||--o{ SAVED_CAREERS : saved_as

  CAREERS ||--|| ROADMAPS : has
  ROADMAPS ||--o{ ROADMAP_STEPS : contains
  USERS ||--o{ USER_ROADMAP_PROGRESS : completes
  ROADMAP_STEPS ||--o{ USER_ROADMAP_PROGRESS : tracked_by

  USERS ||--o{ ASSESSMENTS : submits
  ASSESSMENTS ||--o{ ASSESSMENT_ANSWERS : records
  ASSESSMENTS ||--o{ RECOMMENDATIONS : produces
  CAREERS ||--o{ RECOMMENDATIONS : ranked_in

  COLLEGES ||--o{ COLLEGE_COURSES : offers
  COURSES ||--o{ COLLEGE_COURSES : taught_at
  COLLEGE_COURSES ||--o{ COLLEGE_COURSE_EXAMS : accepts
  ENTRANCE_EXAMS ||--o{ COLLEGE_COURSE_EXAMS : admits_via
  CAREERS ||--o{ CAREER_EXAMS : requires
  ENTRANCE_EXAMS ||--o{ CAREER_EXAMS : listed_for
  CAREERS ||--o{ CAREER_COURSES : studied_via
  COURSES ||--o{ CAREER_COURSES : prepares_for

  SCHOLARSHIPS ||--o{ SCHOLARSHIP_COURSES : funds
  COURSES ||--o{ SCHOLARSHIP_COURSES : eligible_for
  USERS ||--o{ SAVED_SCHOLARSHIPS : bookmarks
  SCHOLARSHIPS ||--o{ SAVED_SCHOLARSHIPS : saved_as

  USERS ||--o{ BUDGET_PLANS : creates
  BUDGET_PLANS ||--o{ BUDGET_ITEMS : contains
  USERS ||--o{ AUDIT_LOGS : acts_in

  USERS {
    int user_id PK
    varchar full_name
    varchar email UK
    varchar password_hash
    tinyint role_id FK
    boolean is_active
  }
  USER_PROFILES {
    int user_id PK, FK
    enum education_level
    enum stream
    decimal marks
    varchar career_goal
    varchar entrance_exam
  }
  CAREERS {
    int career_id PK
    varchar slug UK
    varchar title
    smallint category_id FK
    tinyint minimum_marks
    decimal salary_min
    decimal salary_max
    enum growth
    enum difficulty
    boolean is_demo
  }
  ROADMAP_STEPS {
    int step_id PK
    int roadmap_id FK
    tinyint step_no
    varchar title
    tinyint duration_weeks
  }
  ASSESSMENTS {
    int assessment_id PK
    int user_id FK
    varchar engine_version
    json profile_snapshot
    timestamp submitted_at
  }
  RECOMMENDATIONS {
    int recommendation_id PK
    int assessment_id FK
    int career_id FK
    smallint rank_no
    decimal match_score
  }
  COLLEGES {
    int college_id PK
    varchar name
    varchar state
    varchar city
    enum institution_type
    decimal fee_min
    decimal fee_max
    boolean is_demo
  }
  SCHOLARSHIPS {
    int scholarship_id PK
    varchar name
    varchar provider
    enum category
    enum education_level
    decimal amount
    boolean is_verified
  }
  BUDGET_PLANS {
    int plan_id PK
    int user_id FK
    varchar plan_name
    decimal duration_years
  }
  BUDGET_ITEMS {
    int item_id PK
    int plan_id FK
    enum item_type
    decimal amount
    enum frequency
  }
  AUDIT_LOGS {
    bigint log_id PK
    int actor_user_id FK
    varchar action
    varchar table_name
    varchar record_id
    json details
  }
```

> `CAREER_RELATED` is a self-referencing many-to-many table. MySQL cannot put a
> `CHECK (career_id <> related_career_id)` on a column used by a cascading
> foreign key, so the rule is enforced by `trg_career_related_before_insert`.

---

## 5. Design and normalisation

- **3NF core.** Catalogue facts live once (`careers`, `colleges`,
  `scholarships`); multi-valued attributes are junction tables
  (`career_skills`, `career_streams`, `college_course_exams`, ...).
- **One-to-one profile.** `user_profiles.user_id` is both PK and FK, so a user
  can have at most one profile.
- **Composite primary keys** prevent duplicate relations, e.g.
  `saved_careers(user_id, career_id)`, `user_roadmap_progress(user_id, step_id)`.
- **JSON is limited to snapshots and audit payloads.** `assessments.profile_snapshot`
  preserves the exact profile used for a historical result. `audit_logs.details`
  stores structured change data. Neither is used for relational querying.
- **Denormalised views are read-only projections.** `v_career_details` uses
  `GROUP_CONCAT` to build display lists for the API; the base tables remain
  normalised.
- **Derived values are computed, not stored.** Completion percentage and budget
  totals come from views/functions, so they can never drift out of sync.
- **Restrict vs cascade.** Reference data such as `roles` and
  `career_categories` uses `ON DELETE RESTRICT`; user-owned rows cascade on
  account deletion.

---

## 6. Views (`03_views.sql`)

| View | Used by | What it does |
|------|---------|--------------|
| `v_career_details` | career list/detail API | Joins category and aggregates streams, core skills, tools, exams, courses, related careers, step count |
| `v_career_recommendation_summary` | assessment history / procedures | Recommendation rows with user, career, score band |
| `v_user_roadmap_progress` | roadmap progress API | Total/completed steps and completion % per user × roadmap |
| `v_college_course_details` | college detail API | College + course + linked entrance exams |
| `v_scholarship_details` | scholarship API | Scholarship + eligible course names |
| `v_saved_career_details` | saved careers API | Bookmark plus latest stored match score |
| `v_budget_summary` | budget planner API | Annual/one-time costs, assistance, total and remaining expense |
| `v_assessment_history` | assessment history API | Attempt summary: count, average, best score, top career |
| `v_admin_statistics` | admin dashboard | Single-row table counts |

---

## 7. Functions (`04_functions.sql`)

All three are `DETERMINISTIC NO SQL`, so they are safe in `SELECT` lists and
can be used inside views/procedures.

| Function | Returns | Rule |
|----------|---------|------|
| `fn_roadmap_completion_pct(completed, total)` | `DECIMAL(5,2)` | 0 when total ≤ 0, otherwise clamped 0–100 |
| `fn_remaining_budget(total, assistance)` | `DECIMAL(12,2)` | `GREATEST(0, total - assistance)` |
| `fn_score_band(score)` | `VARCHAR(20)` | Excellent ≥85, Strong ≥70, Moderate ≥50, Exploratory ≥30, else Low |

```sql
SELECT fn_roadmap_completion_pct(2, 5),  -- 40.00
       fn_remaining_budget(1248000, 200000), -- 1048000.00
       fn_score_band(93);                -- Excellent
```

---

## 8. Procedures (`05_procedures.sql`)

| Procedure | Parameters | Demonstrates |
|-----------|------------|--------------|
| `sp_user_recommendation_history` | `IN user_id`, `OUT total` | IN + OUT, view query |
| `sp_careers_by_category` | `IN category` | IN parameter, `LIKE` filter |
| `sp_roadmap_progress` | `IN user_id`, `INOUT summary` | INOUT parameter, `FORMAT` |
| `sp_assessment_summary` | `IN id`, `OUT avg`, `OUT top` | Two OUT parameters |
| `sp_total_education_budget` | `IN plan_id`, 4 × `OUT` | Aggregation + stored function |
| `sp_roadmap_completion_report` | `IN user_id` | Cursor, loop, `CONTINUE HANDLER`, temporary table |
| `sp_toggle_roadmap_step` | `IN user_id`, `IN step_id`, `IN completed`, `OUT pct` | Transaction inside a procedure, `SIGNAL` |

`07_indexes.sql` adds one helper procedure, `sp_add_index`, so the database
contains **8 procedures** in total (7 application procedures + 1 index helper).

Example:

```sql
SET @summary = '';
CALL sp_roadmap_progress(1, @summary);
SELECT @summary;
```

---

## 9. Triggers (`06_triggers.sql`)

| Trigger | Timing | Rule |
|---------|--------|------|
| `trg_careers_after_update` | AFTER UPDATE on `careers` | Writes `audit_logs` only when a tracked field changes |
| `trg_scholarships_after_verify` | AFTER UPDATE on `scholarships` | Audits verified ↔ demo changes |
| `trg_assessments_before_insert` | BEFORE INSERT on `assessments` | Rejects assessments for users without a profile |
| `trg_progress_before_insert` | BEFORE INSERT on `user_roadmap_progress` | Requires a completed profile |
| `trg_career_related_before_insert` | BEFORE INSERT on `career_related` | Rejects self-relations |
| `trg_budget_items_before_insert` | BEFORE INSERT on `budget_items` | Recurring scholarship aid cannot exceed annual planned costs |

The API sets `@current_user_id` on the same pooled connection before an admin
update, so the audit row names the administrator.

---

## 10. Indexes and execution plans (`07_indexes.sql`)

Secondary indexes:

- `users(role_id)`
- `careers(category_id)` and `FULLTEXT(title, description, qualifications)`
- `assessments(user_id, submitted_at DESC)`
- `recommendations(career_id)`
- `saved_careers(career_id)`
- `assessment_answers(assessment_id, question_key)`
- `colleges(state, city)`
- `scholarships(education_level, stream, category)`
- `budget_items(plan_id)`
- `audit_logs(created_at)`

`07_indexes.sql` ends with `EXPLAIN` output showing index use for category
filtering, fulltext search and assessment history access. The `sp_add_index`
helper makes the script safe to re-run.

---

## 11. Seed data and local evaluation accounts

| Account | Email | Role |
|---------|-------|------|
| Demo student | `demo@avenza.test` | student |
| Admin | `admin@avenza.test` | admin |
| Second student | `second@avenza.test` | student |

Passwords are stored as **bcrypt hashes (cost 12)** and verified via `bcrypt.compare`. For security before publishing to GitHub, plaintext evaluation passwords are not printed in documentation (inspect `database/seed/careers.data.mjs` locally or register a fresh student user via `/login`).

Seed volume:

| Entity | Count |
|--------|-------|
| Careers | 60 |
| Roadmap steps | 300 (5 per career) |
| Colleges | 20 |
| Entrance exams | 20 |
| Scholarships | 16 (3 verified, 13 clearly marked demo) |
| Career categories | 15 |
| Skills / tools | 160 (core skills and tool entries share the `skills` table) |
| Demo users | 3 |

Regenerate the seed after editing `seed/careers.data.mjs`:

```bash
node database/seed/build-seed.mjs
```

---

## 12. Viva query bank (`08_viva_queries.sql`)

55 numbered demonstrations covering:

`CREATE/ALTER/INDEX/INSERT…SELECT/UPDATE/DELETE`, transactions, projection,
`BETWEEN`, `IN`, `LIKE`, `DISTINCT`, `LIMIT/OFFSET`, aggregates, `GROUP BY`,
`HAVING`, `WITH ROLLUP`, `SUM(CASE…)`, INNER/LEFT/RIGHT/CROSS/SELF joins,
full-outer-join emulation with `UNION`, single/multi-row/correlated subqueries,
`EXISTS`/`NOT EXISTS`, scalar subqueries, all views, functions, procedures,
cursor output, triggers/audit, `SIGNAL`, window functions (`RANK`,
`PERCENT_RANK`), `UNION`/`UNION ALL`, and `EXPLAIN` plans.

Query 47 toggles a step that is already complete, so it leaves progress
unchanged. Query 48 updates and immediately restores `doctor.minimum_marks`.
The script is safe to re-run.

---

## 13. Transaction demonstration (`09_transaction_demo.sql`)

1. **Commit:** inserts an assessment, four answers and two ranked
   recommendations for user 3, then commits and prints the counts.
2. **Rollback:** a procedure inserts a second recommendation with a duplicate
   `rank_no`, raising `ER_DUP_ENTRY`. The `EXIT HANDLER` rolls back the whole
   attempt and returns `ROLLBACK: duplicate rank 1 prevented a partial
   assessment save.` The orphan count is 0.
3. **Savepoint:** inserts two saved careers, rolls back to a savepoint (keeping
   only the first), commits, prints the surviving row, then deletes the
   demonstration rows.
4. The script ends with notes on atomicity, consistency, isolation and
   durability.

---

## 14. Troubleshooting

| Symptom | Cause / fix |
|---------|-------------|
| `DELIMITER` errors when pasting via a GUI | Use the `mysql` CLI with `< file.sql`; GUIs often send the whole file as one statement |
| `Cannot add or update a child row` | Run `02_seed_data.sql` before scripts that reference seeded IDs |
| `Unknown column` after editing schema | Re-run `01_schema.sql` then the full order; views are not automatically rebuilt |
| `The MySQL server is running with the --secure-file-priv option` | Not used by this project; no file I/O is required |
| Mojibake in console output | The database is `utf8mb4`; the Windows console may not render `₹`. The API/JSON output is correct |
| `mysql: [Warning] Using a password on the command line` | Harmless CLI warning |

---

## 15. Ownership and cleanup

- `01_schema.sql` is the single source of truth for structure.
- `02_seed_data.sql` is generated; do not hand-edit it.
- The API smoke test (`cd server && npm run test:api`) creates a temporary
  student, exercises every resource, then deletes the account. It also creates
  and deletes temporary careers/colleges/exams/scholarships.
- Admin trigger demonstrations append rows to `audit_logs`. They are expected
  evidence, not errors.
- Incremental migration [`10_ai_migration.sql`](10_ai_migration.sql) adds 4 AI tables (`ai_conversations`, `ai_messages`, `ai_generated_roadmaps`, `ai_roadmap_steps`) and 3 views (`v_ai_conversation_summary`, `v_ai_generated_roadmap_summary`, `v_ai_usage_statistics`) non-destructively onto an existing `avenza_db` instance.
