# DBMS Viva Guide — AVENZA

> **Database:** MySQL 8.0.16+ (CHECK constraints) · InnoDB · `utf8mb4_unicode_ci`
> **Database name:** `avenza_db`
> **Source of truth:** `database/01_schema.sql`
> **Scripts:** `01_schema.sql` → `02_seed_data.sql` → `03_views.sql` →
> `04_functions.sql` → `05_procedures.sql` → `06_triggers.sql` →
> `07_indexes.sql` → `08_viva_queries.sql` → `09_transaction_demo.sql`

> **Honesty note for the viva:** all salaries, fees, eligibility thresholds,
> exam links and scholarship amounts are **illustrative sample data created for
> this academic project**. They are not verified against official institutions.
> The application labels them as demo/illustrative data.

---

## 1. What the database does

The database is not a toy table for one screen. It backs the whole application:

- authentication and roles,
- student profiles and their multi-valued interests/strengths/preferences,
- a 60-career catalogue with streams, skills, tools, exams, courses and
  related careers,
- 5-step roadmaps and per-user completion,
- assessments, stored answers and ranked recommendations,
- colleges, courses and entrance-exam admission links,
- scholarships and saved scholarships,
- budget plans and line items,
- an audit trail written by triggers.

It is deliberately normalised, with read-only views for screen-shaped data.

---

## 2. Schema map (37 tables)

### Authentication and identity
| Table | Purpose | Key |
|-------|---------|-----|
| `roles` | `student`, `admin` | `role_id` PK, `role_name` UNIQUE |
| `users` | account + bcrypt hash | `user_id` PK, `email` UNIQUE |

### Student profile (1:1 + junction lists)
| Table | Purpose | Key |
|-------|---------|-----|
| `user_profiles` | one profile per user | `user_id` PK **and** FK |
| `interests` | interest dictionary | `interest_id` PK |
| `strengths` | strength dictionary | `strength_id` PK |
| `user_interests` | chosen interests | `(user_id, interest_id)` PK |
| `user_strengths` | chosen strengths | `(user_id, strength_id)` PK |
| `profile_preferences` | priorities / work prefs | `(user_id, preference_type, preference_value)` PK |
| `skills` | skill dictionary | `skill_id` PK |
| `user_skills` | optional self-rated skills | `(user_id, skill_id)` PK |

### Career catalogue
| Table | Purpose | Key |
|-------|---------|-----|
| `career_categories` | 15 categories | `category_id` PK |
| `streams` | PCM, PCB, Commerce, Arts, … | `stream_id` PK |
| `careers` | 60 careers | `career_id` PK, `slug` UNIQUE |
| `career_streams` | career ↔ stream | `(career_id, stream_id)` PK |
| `career_skills` | career ↔ skill + `importance` | `(career_id, skill_id)` PK |
| `career_interests` | career ↔ interest | `(career_id, interest_id)` PK |
| `career_related` | self-referencing many-to-many | `(career_id, related_career_id)` PK |
| `saved_careers` | bookmarks + personal reason | `(user_id, career_id)` PK |

### Roadmaps
| Table | Purpose | Key |
|-------|---------|-----|
| `roadmaps` | one per career | `roadmap_id` PK, `career_id` UNIQUE |
| `roadmap_steps` | 5 steps per roadmap | `step_id` PK, `(roadmap_id, step_no)` UNIQUE |
| `user_roadmap_progress` | completed steps | `(user_id, step_id)` PK |

### Assessments and recommendations
| Table | Purpose | Key |
|-------|---------|-----|
| `assessments` | one attempt | `assessment_id` PK |
| `assessment_answers` | question/answer pairs | `answer_id` PK, `(assessment_id, question_key, answer_value)` UNIQUE |
| `recommendations` | ranked results | `recommendation_id` PK, `(assessment_id, rank_no)` UNIQUE |

### Colleges, courses, exams
| Table | Purpose | Key |
|-------|---------|-----|
| `colleges` | 20 colleges | `college_id` PK |
| `courses` | degree/diploma dictionary | `course_id` PK |
| `college_courses` | college offers course (+ fee, seats) | `(college_id, course_id)` PK |
| `entrance_exams` | 20 exams | `exam_id` PK |
| `career_exams` | career ↔ exam | `(career_id, exam_id)` PK |
| `career_courses` | career ↔ course | `(career_id, course_id)` PK |
| `college_course_exams` | admission link | `(college_id, course_id, exam_id)` PK |

### Scholarships
| Table | Purpose | Key |
|-------|---------|-----|
| `scholarships` | 16 listings | `scholarship_id` PK |
| `scholarship_courses` | eligible courses | `(scholarship_id, course_id)` PK |
| `saved_scholarships` | bookmarks | `(user_id, scholarship_id)` PK |

### Budget and auditing
| Table | Purpose | Key |
|-------|---------|-----|
| `budget_plans` | per-user plan | `plan_id` PK |
| `budget_items` | line items | `item_id` PK |
| `audit_logs` | trigger-written trail | `log_id` PK |

### Gemini AI integration (`10_ai_migration.sql`)
| Table | Purpose | Key & Relationship |
|-------|---------|--------------------|
| `ai_conversations` | per-user AI chat threads | `id` PK, `user_id` FK → `users(user_id)` ON DELETE CASCADE |
| `ai_messages` | ordered user/assistant turns | `id` PK, `conversation_id` FK → `ai_conversations(id)` ON DELETE CASCADE |
| `ai_generated_roadmaps` | saved personalized AI roadmaps | `id` PK, `user_id` FK → `users`, `career_id` FK → `careers` |
| `ai_roadmap_steps` | structured milestones per AI roadmap | `id` PK, `UNIQUE(roadmap_id, step_number)`, FK → `ai_generated_roadmaps` CASCADE |

Run this to confirm the count (37 base tables + 4 incremental AI tables):

```sql
SELECT COUNT(*) AS tables
  FROM information_schema.tables
 WHERE table_schema = 'avenza_db' AND table_type = 'BASE TABLE';
-- 41
```

---

## 3. Normalisation

### Functional dependencies (FDs) on core AVENZA relations
Let us denote `→` for functional determination:
1. **`users(user_id, email, name, password_hash, role_id, created_at)`**
   - `user_id → email, name, password_hash, role_id, created_at`
   - `email → user_id, name, password_hash, role_id, created_at` (due to `UNIQUE(email)`)
   - Candidate keys: `{user_id}`, `{email}`. Primary key: `user_id` (chosen over `email` so FKs use fixed-width 8-byte `BIGINT` instead of variable `VARCHAR`).
2. **`user_profiles(user_id, education_level, stream, marks_percentage, career_goal, entrance_exam, updated_at)`**
   - `user_id → education_level, stream, marks_percentage, career_goal, entrance_exam, updated_at`
   - Candidate/Primary key: `{user_id}` (`1:1` with `users`, separated so auth queries stay narrow).
3. **`careers(career_id, slug, title, category_id, description, eligibility, qualifications, minimum_marks, salary_min, salary_max, duration_years, growth, difficulty, is_demo)`**
   - `career_id → slug, title, category_id, description, ..., is_demo`
   - `slug → career_id, title, category_id, ...` (`UNIQUE(slug)`)
   - Category attributes live in **`career_categories(category_id, name, slug, description)`** (`category_id → name, slug, description`), eliminating transitive FD `career_id → category_id → category_name`.
4. **`college_courses(college_id, course_id, annual_fee, seats)`**
   - `(college_id, course_id) → annual_fee, seats`
   - Partial dependencies are avoided because college attributes (`name, state, city`) live in `colleges(college_id, ...)` and course attributes (`name, level, duration_years`) live in `courses(course_id, ...)`.
5. **`budget_plans(plan_id, user_id, plan_name, course_name, duration_years)`** & **`budget_items(item_id, plan_id, item_type, label, amount, frequency)`**
   - `plan_id → user_id, plan_name, course_name, duration_years`
   - Derived totals (`annual_cost`, `total_course_cost`, `remaining_expense`) are **not** stored as columns; they are computed from `budget_items` via `v_budget_summary` + `fn_remaining_budget`, eliminating update anomalies.

### First normal form (1NF)
Every column holds one atomic value. Multi-valued facts are moved to junction tables: `career_skills`, `career_streams`, `career_tools`, `career_interests`, `career_exams`, `career_courses`, `career_related`, `user_interests`, `user_strengths`, `user_skills`, `college_courses`, `college_course_exams`, `scholarship_courses`, etc. No comma-separated IDs are stored in a column.

The one exception is deliberate and documented: `v_career_details` uses `GROUP_CONCAT` to build display strings. That is a **view projection**, not a base table, and it is read-only.

### Second normal form (2NF)
Every base table is in 1NF and every non-prime attribute depends on the **whole** candidate key (no partial dependencies on a proper subset of a composite key).
- In `saved_careers(user_id, career_id, personal_reason, saved_at)`, `personal_reason` and `saved_at` depend on `{user_id, career_id}`, not on `user_id` or `career_id` alone.
- In `college_courses(college_id, course_id, annual_fee, seats)`, `annual_fee` and `seats` describe that specific pairing. Storing `college_name` here would violate 2NF because `college_id → college_name` is a partial dependency; separating `colleges` eliminates it.

### Third normal form (3NF) and BCNF analysis
No non-prime attribute has a transitive dependency `Key → X → Y` where `X` is non-key:
- Category name and description live only in `career_categories` (`careers` references `category_id` FK).
- Course level and duration live only in `courses` (`career_courses`, `college_courses`, and `scholarship_courses` reference `course_id`).
- Role name lives only in `roles` (`users` references `role_id`).
- Computed aggregates (roadmap %, remaining budget) come from `v_user_roadmap_progress` + `fn_roadmap_completion_pct` and `v_budget_summary` + `fn_remaining_budget` rather than redundant columns.

**BCNF check (`X → A` implies `X` is a superkey):**
Every normalised AVENZA base table (`users`, `roles`, `user_profiles`, `career_categories`, `careers`, `skills`, `roadmaps`, `roadmap_steps`, `colleges`, `courses`, `college_courses`, `entrance_exams`, `scholarships`, `budget_plans`, `budget_items`, `saved_careers`, etc.) has only candidate keys on the left-hand side of all non-trivial FDs (including alternate candidate keys like `users.email`, `careers.slug`, `skills.name`, `courses.name`), so the schema satisfies **BCNF** in addition to **3NF**. Note one intentional nuance on `roadmap_steps`: `{step_id}` and `{roadmap_id, step_number}` are both candidate keys (`PRIMARY KEY(step_id)` and `UNIQUE(roadmap_id, step_number)`), so both determinants are superkeys — still BCNF!

### Lossless join decomposition & dependency preservation
Consider decomposing an unnormalised career-and-college concept `R(career_id, title, category_id, category_name, category_slug)` with FDs:
- `F1`: `career_id → title, category_id`
- `F2`: `category_id → category_name, category_slug`
Decomposing into `R1 = careers(career_id, title, category_id)` and `R2 = career_categories(category_id, category_name, category_slug)`:
- **Lossless join proof (Heath's / binary test):** `R1 ∩ R2 = {category_id}`, and `category_id → category_name, category_slug` (`R2` attributes), so `(R1 ∩ R2)` is a superkey of `R2`. Joining `careers NATURAL JOIN career_categories` reconstructs the exact original relation with zero spurious tuples.
- **Dependency preservation proof:** `F1` is wholly enclosed in `R1` (`careers`) and `F2` is wholly enclosed in `R2` (`career_categories`). Hence `(F1 ∪ F2)+ = F+`, meaning every FD and FK invariant is enforceable without expensive multi-table triggers.
- The same binary test holds across `users ⋈ roles` (`roles.role_id` is superkey of `roles`), `user_profiles ⋈ users`, `roadmap_steps ⋈ roadmaps`, and `budget_items ⋈ budget_plans`.

### What is intentionally denormalised
- `assessments.profile_snapshot` (JSON) freezes the exact profile used for a historical result. Normalising it would make old results change when a user edits their profile.
- `audit_logs.details` (JSON) stores a flexible change payload. It is never used for relational querying.
- The views (`v_*`) are read-only projections for the API. Base tables remain normalised.

---

## 4. Keys and constraints

- **Primary keys** on every table. Junction tables use natural composite keys,
  which also prevent duplicate relations.
- **Foreign keys** with deliberate actions:
  - `ON DELETE CASCADE` for user-owned rows (profile, saved careers, budget
    plans/items, assessments, progress, saved scholarships).
  - `ON DELETE RESTRICT` for reference data (`roles`, `career_categories`) so a
    category in use cannot silently disappear.
- **UNIQUE** constraints: `users.email`, `careers.slug`,
  `roles.role_name`, `roadmaps.career_id`, `roadmap_steps(roadmap_id, step_no)`,
  `recommendations(assessment_id, rank_no)`,
  `assessment_answers(assessment_id, question_key, answer_value)`.
- **CHECK** constraints: marks 0–100, salary min ≤ max, budget amounts ≥ 0,
  seat counts ≥ 0, step numbers ≥ 1.
- **ENUM** columns constrain growth, difficulty, institution type, scholarship
  category/level/stream, budget item type/frequency, education level and
  stream. This keeps the API enums and DB values aligned.
- **Self-reference** `career_related(career_id, related_career_id)`: MySQL will
  not allow a `CHECK (career_id <> related_career_id)` on a column used by a
  cascading FK, so `trg_career_related_before_insert` enforces the rule.

---

## 5. Views (`03_views.sql`) — 9 views

| View | Rows describe | Normalisation role |
|------|---------------|--------------------|
| `v_career_details` | Career + category + streams + core skills + tools + exams + courses + related + step count | Display projection over normalised tables |
| `v_career_recommendation_summary` | Recommendation + user + career + score band | Read-only join |
| `v_user_roadmap_progress` | Per user × roadmap totals and % | Derived aggregate |
| `v_college_course_details` | College + course + linked exams | Read-only join |
| `v_scholarship_details` | Scholarship + eligible course names | Read-only aggregate |
| `v_saved_career_details` | Bookmark + latest match score | Read-only join |
| `v_budget_summary` | Plan totals (annual/one-time/assistance/remaining) | Derived aggregate |
| `v_assessment_history` | Attempt count, average, best, top career | Derived aggregate |
| `v_admin_statistics` | One-row table counts | Derived aggregate |

Why views: the API would otherwise repeat the same multi-table joins, and the
aggregate maths (completion %, budget totals) must match in every screen.

`v_admin_statistics` is a single-row view, which is why the admin dashboard can
fetch all counters at once.

---

## 6. Stored functions (`04_functions.sql`) — 3

All are `DETERMINISTIC NO SQL`, so they can appear in `SELECT` lists and inside
views/procedures without breaking replication assumptions.

| Function | Signature | Logic |
|----------|-----------|-------|
| `fn_roadmap_completion_pct` | `(completed INT, total INT) → DECIMAL(5,2)` | Returns 0 when total ≤ 0, otherwise clamps 0–100 and rounds to 2 dp |
| `fn_remaining_budget` | `(total DECIMAL, assistance DECIMAL) → DECIMAL(12,2)` | `GREATEST(0, COALESCE(total,0) - COALESCE(assistance,0))` |
| `fn_score_band` | `(score) → VARCHAR(20)` | Excellent ≥85, Strong ≥70, Moderate ≥50, Exploratory ≥30, else Low |

Demonstration:

```sql
SELECT fn_roadmap_completion_pct(2, 5) AS pct,        -- 40.00
       fn_remaining_budget(1248000, 200000) AS rem,    -- 1048000.00
       fn_score_band(93) AS band;                      -- Excellent
```

Why functions instead of application code: the same rule is used by views, the
API, and viva queries, so there is one definition of "completion" and
"remaining budget".

---

## 7. Stored procedures (`05_procedures.sql`) — 7 (+1 helper)

| Procedure | Parameters | Demonstrates |
|-----------|------------|--------------|
| `sp_user_recommendation_history` | `IN user_id, OUT total` | IN + OUT; queries a view |
| `sp_careers_by_category` | `IN category` | IN parameter, `LIKE` filter |
| `sp_roadmap_progress` | `IN user_id, INOUT summary` | INOUT parameter, `FORMAT`, aggregate |
| `sp_assessment_summary` | `IN id, OUT avg, OUT top` | Two OUT parameters |
| `sp_total_education_budget` | `IN plan_id, 4 × OUT` | Aggregation + stored function |
| `sp_roadmap_completion_report` | `IN user_id` | Cursor, labelled `LOOP`, `CONTINUE HANDLER`, temporary table |
| `sp_toggle_roadmap_step` | `IN user_id, step_id, completed, OUT pct` | Explicit transaction, `SIGNAL`, `ON DUPLICATE KEY UPDATE` |

`07_indexes.sql` also creates one helper procedure, `sp_add_index`, which
creates an index only when it does not already exist so the index script is safe
to re-run. That makes **8 procedures** in the database (7 application
procedures + 1 helper).

Call examples:

```sql
SET @summary = '';
CALL sp_roadmap_progress(1, @summary);
SELECT @summary;

SET @avg = 0, @top = '';
CALL sp_assessment_summary(1, @avg, @top);
SELECT @avg, @top;

CALL sp_roadmap_completion_report(1);
```

The cursor procedure is the classic viva answer for "how do you process rows
one at a time?" — declare cursor, declare `CONTINUE HANDLER FOR NOT FOUND`,
`OPEN`, `LOOP` + `FETCH`, `LEAVE` when done, `CLOSE`.

---

## 8. Triggers (`06_triggers.sql`) — 6

| Trigger | Timing / table | Business rule |
|---------|----------------|---------------|
| `trg_careers_after_update` | AFTER UPDATE `careers` | Writes `audit_logs` only when a tracked field actually changes (`<=>` null-safe comparison) |
| `trg_scholarships_after_verify` | AFTER UPDATE `scholarships` | Audits verified ↔ demo transitions |
| `trg_assessments_before_insert` | BEFORE INSERT `assessments` | Rejects an assessment for a user without a profile (`SIGNAL SQLSTATE '45000'`) |
| `trg_progress_before_insert` | BEFORE INSERT `user_roadmap_progress` | Rejects progress for a user without a profile |
| `trg_career_related_before_insert` | BEFORE INSERT `career_related` | Rejects self-relations |
| `trg_budget_items_before_insert` | BEFORE INSERT `budget_items` | Recurring scholarship aid cannot exceed annual planned costs |

The API sets `@current_user_id` on the same pooled connection before an admin
update, so the audit row names the administrator. The trigger uses
`NULLIF(@current_user_id, 0)` so non-API SQL still produces a valid audit row
with a NULL actor.

Test the rejection triggers individually:

```sql
-- Each of these should FAIL with SQLSTATE 45000:
INSERT INTO career_related (career_id, related_career_id) VALUES (1, 1);
INSERT INTO assessments (user_id, profile_snapshot) VALUES (999, JSON_OBJECT('x', 1));
INSERT INTO budget_items (plan_id, item_type, amount, frequency)
VALUES (1, 'scholarship', 9999999, 'annual');
```

---

## 9. Indexes and execution plans (`07_indexes.sql`)

Secondary indexes:

| Index | Table | Why |
|-------|-------|-----|
| `idx_users_role` | `users(role_id)` | Role joins |
| `idx_careers_category` | `careers(category_id)` | Category filter |
| `ft_careers_search` | `careers(title, description, qualifications)` FULLTEXT | Text search |
| `idx_assessments_user_time` | `assessments(user_id, submitted_at DESC)` | History newest-first |
| `idx_recommendations_career` | `recommendations(career_id)` | Career → recommendation lookups |
| `idx_saved_careers_career` | `saved_careers(career_id)` | Popularity/count |
| `idx_answers_assessment` | `assessment_answers(assessment_id, question_key)` | Answer retrieval |
| `idx_colleges_location` | `colleges(state, city)` | Location filters |
| `idx_scholarships_filters` | `scholarships(education_level, stream, category)` | Catalogue filters |
| `idx_budget_items_plan` | `budget_items(plan_id)` | Plan items |

`07_indexes.sql` ends with `EXPLAIN` statements for a category filter, a
fulltext search, and an assessment-history access path so the viva can compare
"before/after" plans. A helper procedure (`sp_add_index`) keeps the script safe
to re-run.

### Underlying MySQL InnoDB storage & indexing concepts
*AVENZA relies on MySQL 8's standard InnoDB storage engine rather than implementing a custom storage engine; the concepts below explain how MySQL stores and indexes AVENZA's tables physically.*

- **Clustered index (B+tree table organisation):** Every InnoDB table stores its actual row data directly in the leaf pages of the **PRIMARY KEY B+tree** (`16 KB` pages sorted by PK). For example, `careers` rows are physically clustered by `career_id`, and composite-PK junction tables (`career_skills(career_id, skill_id)`) cluster all skills of the same career sequentially on disk for fast joins.
- **Secondary B+tree indexes & double lookup:** Non-PK indexes (`idx_assessments_user_time`, `idx_colleges_location`) store `(indexed_columns, primary_key)` in B+tree leaves. When `SELECT` needs columns outside the index, InnoDB walks the secondary B+tree to get the `PK` and then probes the clustered index (unless the query is covered by the secondary index alone).
- **Inverted index (`FULLTEXT`):** `ft_careers_search` tokenises `(title, description, qualifications)` for `MATCH ... AGAINST` relevance queries without scanning every row (`fulltext` access type in `EXPLAIN`).
- **Hashing (InnoDB Adaptive Hash Index & hash joins):** InnoDB builds an internal in-memory **Adaptive Hash Index (AHI)** automatically for hot B+tree prefix lookups (such as frequent `users(email)` or `careers(slug)` probes), while MySQL 8's optimiser can execute in-memory **Hash Joins** when joining unindexed projections.
- **File organisation (`.ibd` file-per-table):** Each table lives in its own tablespace file inside the MySQL data directory (`avenza_db/*.ibd`), organised into extents and 16 KB pages managed via InnoDB buffer pool, redo log (durability), and undo log (MVCC snapshots & `ROLLBACK`).

---

## 10. The seed (`02_seed_data.sql`)

Generated by `database/seed/build-seed.mjs` from `careers.data.mjs`. Do not
hand-edit the SQL; edit the data file and regenerate:

```bash
node database/seed/build-seed.mjs
```

| Entity | Count |
|--------|-------|
| Careers | 60 |
| Roadmap steps | 300 (5 per career) |
| Colleges | 20 |
| Entrance exams | 20 |
| Scholarships | 16 (3 marked verified samples, 13 clearly demo) |
| Career categories | 15 |
| Skills / tools | 160 (core skills and tool entries share the `skills` table) |
| Demo users | 3 |

Password hashes are **bcrypt cost 12**. Seeded local evaluation emails (passwords defined locally in `database/seed/careers.data.mjs` / omitted from documentation):

| Email | Role |
|-------|------|
| `demo@avenza.test` | student |
| `admin@avenza.test` | admin |
| `second@avenza.test` | student |

The seed also creates a demo assessment and saved careers so the dashboard is
not empty on first login.

---

## 11. The 55-query viva bank (`08_viva_queries.sql`)

The file is numbered 1–55 and safe to re-run. Map for revision:

### DDL / DML (1–7)
1. `CREATE TABLE` with constraints (archive table)
2. `ALTER TABLE` add column + `CHECK`
3. `CREATE INDEX`
4. `INSERT … SELECT`
5. `UPDATE` + `DELETE`
6. `DROP TABLE` cleanup
7. Transaction + rollback

### Basic retrieval (8–13)
8. Projection + `WHERE` + `ORDER BY`
9. `BETWEEN`
10. `IN`
11. `LIKE`
12. `DISTINCT`
13. `LIMIT` + `OFFSET`

### Aggregates (14–18)
14. `COUNT/AVG/MIN/MAX/SUM` in one row
15. `GROUP BY`
16. `HAVING`
17. `WITH ROLLUP`
18. `SUM(CASE …)` budget maths

### Joins (19–26)
19. `INNER JOIN` two tables
20. `INNER JOIN` three tables
21. `LEFT JOIN`
22. `RIGHT JOIN`
23. `CROSS JOIN` (bounded)
24. `SELF JOIN` related careers
25. Self join for top salary per category
26. `FULL OUTER JOIN` emulation via `UNION`

### Subqueries (27–32)
27. Single-row subquery
28. Multi-row subquery
29. Correlated subquery
30. `EXISTS`
31. `NOT EXISTS`
32. Scalar subquery in `SELECT`

### Views (33–39)
33. `v_career_details`
34. `v_career_recommendation_summary`
35. `v_user_roadmap_progress`
36. `v_college_course_details`
37. `v_scholarship_details`
38. `v_budget_summary`
39. `v_admin_statistics`

### Routines (40–46)
40. Three stored functions
41. Function + aggregate
42. IN + OUT procedure
43. INOUT procedure
44. Two OUT parameters
45. Budget procedure using the stored function
46. Cursor report

### Triggers and transactions (47–49)
47. Transactional progress toggle (idempotent — restores the same state)
48. Trigger writes an audit row, then restores the original value
49. `SIGNAL` rejection demonstrations (run individually; both must fail)

### Window functions and set operations (50–53)
50. `RANK()` within each assessment
51. `PERCENT_RANK()` by category salary
52. `UNION` (deduplicates)
53. `UNION ALL` (keeps duplicates, adds a source column)

### Plans (54–55)
54. `EXPLAIN` category filter + fulltext search
55. `EXPLAIN` recommendation access path

> Queries 47 and 48 deliberately leave the data unchanged after they finish.
> Query 49's failing statements are commented out so the whole file still runs
> cleanly; run them one at a time during the viva to show the error.

---

## 12. Transaction / ACID demonstration (`09_transaction_demo.sql`)

Three scenarios run in order:

### A. Commit (atomic success)
`START TRANSACTION` → insert an assessment for user 3 → insert 4 answers →
insert 2 ranked recommendations → `COMMIT` → print counts.

Demonstrates **atomicity**: either all four tables receive rows or none do.

### B. Rollback (duplicate rank)
A procedure inserts a second recommendation with the same `rank_no` for the
same assessment, violating the unique key. An `EXIT HANDLER FOR SQLEXCEPTION`
runs `ROLLBACK` and returns:

```
ROLLBACK: duplicate rank 1 prevented a partial assessment save.
```

Then the script proves the orphan count is 0.

Demonstrates **consistency**: the unique constraint prevents a corrupt ranking,
and the handler prevents a half-written assessment.

### C. Savepoint
Insert two saved careers → `SAVEPOINT keep_first` → insert/keep one → delete the
second path → `ROLLBACK TO SAVEPOINT` → `COMMIT` → print the surviving row →
delete the demonstration rows.

Demonstrates **partial rollback**: you can undo part of a transaction without
discarding everything.

### D. Isolation / durability notes
InnoDB provides row-level locking and repeatable-read isolation by default;
committed data survives a restart because of the redo log. The script ends with
a short comment block summarising ACID in the context of this schema.

Run it:

```bash
mysql -u root -p --default-character-set=utf8mb4 < database/09_transaction_demo.sql
```

---

## 13. Suggested 10-minute DBMS demo

1. `SHOW TABLES;` → 37 base tables.
2. Show `01_schema.sql` sections: users/profile, catalogue, roadmaps,
   assessments, colleges/exams, scholarships, budget, audit.
3. Explain one junction table (`career_skills`) and the composite PK.
4. `SELECT * FROM v_career_details WHERE slug = 'ai-engineer';`
5. Run `fn_roadmap_completion_pct(2,5)` and `fn_remaining_budget(...)`.
6. `CALL sp_roadmap_completion_report(1);` (cursor).
7. Trigger demo: update a career salary, show the new `audit_logs` row, revert.
8. Run the `SIGNAL` self-relation insert and show the error.
9. `EXPLAIN` a category filter and a fulltext search.
10. Run `09_transaction_demo.sql` and explain commit → rollback → savepoint.
11. Finish with 2–3 window-function queries from section 50–51.

---

## 14. Viva questions and model answers

**Q1. Why MySQL and not MongoDB?**
The data is highly relational: careers share categories, skills, streams,
exams, courses; users have many-to-many interests; recommendations reference
assessments and careers. Foreign keys, joins, transactions and constraints are
exactly what this domain needs. A document store would duplicate catalogue data
and lose referential integrity.

**Q2. What is the degree of the relationship between users and careers?**
Many-to-many through `saved_careers`. A user can save many careers and a career
can be saved by many users. The composite PK prevents duplicates.

**Q3. Why is `user_profiles.user_id` both PK and FK?**
It enforces a strict one-to-one relationship: a user can have at most one
profile, and a profile cannot exist without a user. `ON DELETE CASCADE` removes
the profile with the account.

**Q4. What is a self-referencing relationship here?**
`career_related(career_id, related_career_id)`, both FK to `careers`. It stores
"suggested backup pathways". A trigger rejects `career_id = related_career_id`.

**Q5. Why can't you use a CHECK for the self-relation?**
MySQL disallows a CHECK constraint that references a column used by a cascading
foreign key in some configurations, so the rule is enforced in a BEFORE INSERT
trigger with `SIGNAL SQLSTATE '45000'`.

**Q6. Explain 3NF using this schema.**
In `careers`, the category name is not stored; only `category_id`. The name
lives once in `career_categories`. If a category is renamed, only one row
changes. `scholarships` stores provider/category/level as facts of that
scholarship, not copies of another table's non-key column.

**Q7. Where is denormalisation and why is it acceptable?**
`assessments.profile_snapshot` freezes the profile used for a past result, so
editing the profile later does not rewrite history. `audit_logs.details` is a
flexible JSON payload. The `v_*` views use `GROUP_CONCAT` for display. None of
these is used as the authoritative source for relational queries.

**Q8. What is the difference between a view and a table?**
A view is a stored query; it holds no data of its own. `v_budget_summary`
computes totals from `budget_plans` and `budget_items`, so it cannot drift.
A table stores rows.

**Q9. Why use a stored function for completion percentage?**
One definition, reused by views, the API and viva queries. It also guards
division by zero and clamps the result, so no caller can produce 140 % or
`NULL`.

**Q10. Deterministic vs non-deterministic functions?**
A deterministic function always returns the same output for the same input.
`fn_remaining_budget` is deterministic; `NOW()` is not. Declaring
`DETERMINISTIC NO SQL` lets MySQL optimise and allows use in views.

**Q11. What does `INOUT` mean in `sp_roadmap_progress`?**
The caller passes a value in, the procedure reads it and writes a new value
back to the same variable (`@summary`). `IN` is read-only inside; `OUT` starts
as NULL and is only written.

**Q12. Why a cursor in `sp_roadmap_completion_report`?**
To process each roadmap row one at a time and insert a formatted row into a
temporary table. Set-based SQL is usually preferred, but the cursor is a
required DBMS concept and is appropriate for a sequential report.

**Q13. What is a `CONTINUE HANDLER FOR NOT FOUND`?**
It fires when a `FETCH` finds no more rows. The handler sets a flag
(`v_done = 1`), and the loop then `LEAVE`s. Without it the cursor raises an
error at the end.

**Q14. What is `SIGNAL SQLSTATE '45000'`?**
It raises a user-defined error. The API's central error handler maps SQLSTATE
45000 to HTTP 400 and returns the message. It is how triggers enforce business
rules (self-relation, missing profile, excessive scholarship).

**Q15. Difference between BEFORE and AFTER triggers here?**
BEFORE triggers validate/reject a row (self-relation, missing profile, budget
rule) and can still stop the insert. AFTER triggers cannot change the row and
are used to write audit records once the change is accepted.

**Q16. How does the audit trigger know who made the change?**
The API sets `@current_user_id` on the same pooled connection before the
update. The trigger reads it with `NULLIF(@current_user_id, 0)`. If plain SQL
runs without it, the actor is NULL rather than a wrong user.

**Q17. Why `<=>` in the trigger condition?**
`<=>` is MySQL's null-safe equality. A normal `=` returns NULL when either side
is NULL, which would make the `IF NOT (...)` logic unreliable. `<=>` treats
`NULL <=> NULL` as true.

**Q18. Why composite primary keys on junction tables?**
They enforce uniqueness of the relationship and provide the index used by
joins. `saved_careers(user_id, career_id)` cannot contain the same pair twice,
so "save" is idempotent at the database level.

**Q19. What is the purpose of `ON DELETE CASCADE` vs `RESTRICT`?**
User-owned rows should disappear with the account (cascade). Reference data in
use must not silently vanish (restrict), so a category with careers cannot be
deleted by accident.

**Q20. How does the recommendation table stay consistent?**
`recommendations` has FK to `assessments` and `careers`, plus
`UNIQUE(assessment_id, rank_no)`. The unique key prevents two careers claiming
rank 1 in the same attempt, which is exactly what the rollback demo exploits.

**Q21. Explain the transaction demo in one sentence.**
It commits a valid multi-table assessment save, then shows a duplicate-rank
insert being rolled back by an exception handler, then shows a savepoint
keeping only part of a transaction — demonstrating atomicity, consistency and
partial rollback.

**Q22. What is a savepoint?**
A named point inside a transaction. `ROLLBACK TO SAVEPOINT name` undoes work
after that point while keeping earlier work; `COMMIT` then persists the rest.

**Q23. What is the difference between `UNION` and `UNION ALL`?**
`UNION` removes duplicate rows (and sorts); `UNION ALL` keeps everything and is
faster. Queries 52–53 demonstrate both.

**Q24. What does `WITH ROLLUP` add?**
Super-aggregate rows: per-group totals plus a grand total. Query 17 shows
category counts plus an overall total.

**Q25. Why `EXPLAIN`?**
To see the access plan: which index is used, how many rows are examined, whether
a full scan or filesort happens. It justifies the indexes in section 9.

**Q26. What is a FULLTEXT index used for here?**
Career title/description/qualifications search. `MATCH … AGAINST` is faster and
more relevant than `LIKE '%term%'`, which cannot use a normal B-tree index.

**Q27. Why is `LIMIT` handled differently from other inputs?**
MySQL does not accept placeholders for `LIMIT`/`OFFSET` in every driver path,
so the API validates them as integers, clamps them, and inlines them. Every
other value is a prepared-statement parameter, preventing SQL injection.

**Q28. How is data integrity protected at three levels?**
Database: PK/FK/UNIQUE/CHECK/ENUM/triggers. Server: validation + transactions +
role guards. Client: controlled forms and UI hints. The database is the final
authority.

**Q29. What happens when a user is deleted?**
Their profile, saved careers, assessments/answers/recommendations, roadmap
progress, budget plans/items and saved scholarships cascade. Audit rows keep
`actor_user_id` nullable/set-null so history is not destroyed.

**Q30. How would you scale this?**
Add read replicas for catalogue reads, cache `v_career_details`/stats, move the
auth rate limiter to Redis, add pagination everywhere (already present), and
keep writes on the primary. The schema is already indexed for the common
filters.

---

## 15. Common errors and fixes

| Error | Cause | Fix |
|-------|-------|-----|
| `DELIMITER` error | Pasting a routine into a GUI that sends the whole file at once | Use the `mysql` CLI with `< file.sql` |
| `Cannot add or update a child row` | Seed not loaded before dependent inserts | Run scripts in order 01 → 09 |
| `Unknown column` after schema edit | Views/functions still reference the old shape | Re-run `01` then `03`–`07` |
| `Duplicate entry` on recommendations | Two rows with the same `(assessment_id, rank_no)` | Expected in the rollback demo; check rank numbering |
| `SQLSTATE 45000` on insert | A trigger rejected the row | Read the message: missing profile, self-relation, or excessive scholarship |
| Mojibake `₹` in Windows console | Console code page | Data is `utf8mb4`; the API/JSON is correct. Use `--default-character-set=utf8mb4` |
| `Using a password on the command line` | mysql CLI warning | Harmless |

---

## 16. Cleanup / reset

Re-running `01_schema.sql` drops and recreates `avenza_db`, erasing all users,
saved careers, assessments, budget plans and audit history, then the remaining
scripts restore the seeded demo state. This is the intended way to return to a
clean demo before an evaluation.

The API smoke test (`cd server && npm run test:api`) creates temporary
student and catalogue rows, exercises every core and AI resource, and deletes
them again. Trigger demonstrations legitimately append audit rows; that is
evidence, not corruption.

---

## 17. Incremental AI Migration (`10_ai_migration.sql`)

To add Gemini AI persistence cleanly without dropping existing user data, `database/10_ai_migration.sql` uses `USE avenza_db;` and `CREATE TABLE IF NOT EXISTS`:

- **One-to-many relationships:** `users(user_id)` → `ai_conversations(id)` → `ai_messages(id)` (`ON DELETE CASCADE`), and `ai_generated_roadmaps(id)` → `ai_roadmap_steps(id)` (`ON DELETE CASCADE`).
- **3NF Compliance:** `ai_generated_roadmaps` references `careers(career_id)` rather than duplicating career titles or categories, and summary views (`v_ai_conversation_summary`, `v_ai_generated_roadmap_summary`, `v_ai_usage_statistics`) compute aggregate message/step counts dynamically rather than storing redundant counter columns.
- **Indexing:** Composite index `idx_ai_conv_user_updated(user_id, updated_at DESC)` serves owner chat lists newest-first; `idx_ai_msg_conv_order(conversation_id, created_at ASC, id ASC)` accelerates thread loading; `idx_ai_roadmap_user_created(user_id, created_at DESC)` retrieves user roadmaps without full table scans.
- **Transactions & Security:** Saving an AI conversation turn (`aiRepo.appendConversationTurn`) or generated roadmap (`aiRepo.createGeneratedRoadmap`) wraps multi-table inserts inside `withTransaction`. Every read/delete query includes `WHERE user_id = ?` so one user cannot access another user's AI threads or roadmaps, and Gemini never executes SQL or accesses database credentials directly.
