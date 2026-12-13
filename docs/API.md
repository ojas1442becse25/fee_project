# AVENZA REST API Reference

Base URL (development): `http://127.0.0.1:5000/api`
Base URL through the Vite dev server (recommended): `http://localhost:5173/api`

All requests and responses are JSON (`utf-8`). Values marked **₹** are numbers in
lakhs (LPA) or rupees exactly as documented. Every salary, fee, eligibility and
scholarship figure in the seed data is **illustrative demo data**, not a
verified real-world fact.

---

## 1. Authentication model

The API issues a signed **JWT** and stores it in an **httpOnly cookie** named
`avenza_token`.

- `HttpOnly` — JavaScript cannot read the token.
- `SameSite=Lax` — sent on same-site navigations and same-origin fetches.
- `Secure` — enabled when `COOKIE_SECURE=true` (production/HTTPS).
- Lifetime — `JWT_EXPIRES_IN` (default `7d`).

Every request is also accepted with a standard bearer header, which is useful
for `curl` and automated tests:

```
Authorization: Bearer <token>
```

The token is **never returned in the JSON body** for login/register, so the
browser client cannot accidentally persist it in LocalStorage. The server
looks up the user on every request, so deactivating an account takes effect
immediately.

### Roles

| Role | Access |
|------|--------|
| guest (no token) | Public catalogue, previews, career compare/switch, budget preview |
| `student` | All guest routes + own profile, assessments, saved careers, roadmaps, budgets |
| `admin` | Everything above + `/api/admin/*` write operations |

Missing token on a protected route → `401`. Valid token without the `admin`
role on an admin route → `403`.

### Origin guard and rate limiting

- Mutating requests (`POST`, `PUT`, `PATCH`, `DELETE`) that include an `Origin`
  header must come from an origin listed in `CLIENT_ORIGIN`
  (`http://127.0.0.1:5173`, `http://localhost:5173` by default). Otherwise
  `403`.
- Non-browser clients (curl, test script) send no `Origin` and are allowed.
- `/api/auth/login` and `/api/auth/register` are limited to 30 attempts per
  15 minutes per IP + path. Over the limit → `429` with `Retry-After`.

---

## 2. Response conventions

### Success

A successful response returns the resource object directly (no `{ data: ... }`
envelope). List endpoints return:

```json
{
  "items": [],
  "total": 60,
  "page": 1,
  "limit": 12,
  "pages": 5
}
```

Some nested lists return only `{ "items": [...], "total": n }` where pagination
does not apply (saved careers, assessments, roadmaps, budgets).

### Errors

Every error uses one shape:

```json
{
  "error": {
    "message": "Marks must be between 0 and 100.",
    "status": 400,
    "details": { "field": "marks" }
  }
}
```

`details` is `null` when there is no field-level hint. Common status codes:

| Status | Meaning |
|--------|---------|
| 400 | Validation failure, bad enum value, missing field |
| 401 | No/expired session, wrong credentials |
| 403 | Authenticated but not allowed (admin-only, bad origin) |
| 404 | Resource not found, or not owned by the current user |
| 409 | Duplicate email, duplicate unique row |
| 429 | Too many auth attempts |
| 500 | Unexpected server error (details hidden in production) |
| 503 | Database unreachable |

### Pagination

`?page=1&limit=12` on list endpoints. `page` is 1-based. `limit` is capped per
endpoint (careers/colleges 60, exams 100, admin lists 100). Out-of-range values
return `400`. `LIMIT`/`OFFSET` are validated integers before they are inlined
into SQL; every other value is a prepared-statement parameter.

### Field casing

Public **list** endpoints return camelCase. Public **detail** endpoints for
colleges and exams return the raw MySQL row (snake_case) because they are
assembled from joins. Budget plans intentionally use snake_case
(`plan_id`, `total_course_cost`, `remaining_expense`, `items[].item_type`).

---

## 3. Health

### `GET /api/health`

Public. Confirms the pool can reach MySQL.

```json
{
  "status": "ok",
  "database": "avenza_db",
  "mysql": "8.0.x"
}
```

---

## 4. Authentication

### `POST /api/auth/register`

Public. Creates a student account, sets the auth cookie, returns the session.

Request:

```json
{
  "name": "Asha Rao",
  "email": "asha@example.com",
  "password": "StrongPass1"
}
```

Rules: name 2–60 chars; valid email; password 8–72 chars with at least one
letter and one number. Response `201`:

```json
{
  "user": { "id": 4, "name": "Asha Rao", "email": "asha@example.com", "role": "student" },
  "profile": null
}
```

`profile` is `null` until the discovery assessment saves one.
Duplicate email → `409`.

### `POST /api/auth/login`

Public. Verifies the bcrypt hash (cost 12) and sets the cookie.

```json
{ "email": "demo@avenza.test", "password": "<YOUR_ACCOUNT_PASSWORD>" }
```

Response `200`: same `{ user, profile }` shape as register. Wrong credentials →
`401` with a deliberately generic message.

### `POST /api/auth/logout`

Clears the cookie. Response:

```json
{ "signedOut": true }
```

Idempotent — safe to call without a session.

### `GET /api/auth/me`

**Auth required.** Resolves the cookie/bearer token to the current user and
profile.

```json
{
  "user": { "id": 1, "name": "Demo Student", "email": "demo@avenza.test", "role": "student" },
  "profile": {
    "name": "Demo Student",
    "email": "demo@avenza.test",
    "education": "12th",
    "class": "12th",
    "stream": "PCM",
    "marks": 88,
    "careerGoal": "Technology",
    "entranceExam": "JEE Main",
    "interests": ["Technology", "Mathematics"],
    "skills": ["Problem Solving", "Logical Reasoning"],
    "priorities": ["Growth"],
    "workPreferences": ["Remote"]
  }
}
```

`profile` is `null` when the user has not completed an assessment. `401` when
there is no valid session.

---

## 5. Profile

Both routes require authentication and always operate on the caller's own
account (`req.user.id`); there is no user id in the path.

### `GET /api/profile`

Returns `{ user, profile }` (same shape as `/auth/me`).

### `PUT /api/profile`

Upserts the profile and replaces the multi-valued lists in one transaction.

```json
{
  "name": "Demo Student",
  "email": "demo@avenza.test",
  "education": "12th",
  "stream": "PCM",
  "marks": 88,
  "careerGoal": "Technology",
  "entranceExam": "JEE Main",
  "interests": ["Technology", "Mathematics"],
  "skills": ["Problem Solving"],
  "priorities": ["Growth"],
  "workPreferences": ["Remote"]
}
```

Rules:

- `education` ∈ `10th, 11th, 12th, UG, PG, Diploma`
- `stream` ∈ `PCM, PCB, Commerce, Arts, Vocational, Other`
- `marks` 0–100
- At least one interest and one strength.
- Priorities and work preferences are optional; omitting them preserves the
  stored values.

Returns the updated `{ user, profile }`.

---

## 6. Careers

### `GET /api/careers`

Public. Paginated catalogue with filtering and sorting.

| Query | Type | Notes |
|-------|------|-------|
| `q` | string ≤80 | Title/description/category/skills text match |
| `category` | string | Exact category name |
| `stream` | string | Stream name (PCM, Commerce, …) |
| `growth` | string | `Moderate`, `High`, `Very High` |
| `maxMarks` | number 0–100 | Keep careers whose `minimumMarks ≤ maxMarks` |
| `sort` | string | `title` (default), `salary`, `growth`, `marks` |
| `page`, `limit` | int | Defaults `1`, `12`; max limit 60 |

Each item:

```json
{
  "id": "ai-engineer",
  "careerId": 8,
  "slug": "ai-engineer",
  "title": "AI Engineer",
  "category": "Artificial Intelligence",
  "description": "…",
  "eligibility": "…",
  "qualifications": "…",
  "minimumMarks": 75,
  "salaryMin": 10,
  "salaryMax": 30,
  "salary": "₹10L – ₹30L",
  "growth": "Very High",
  "difficulty": "High",
  "durationYears": 4,
  "streams": ["PCM"],
  "requiredSkills": ["Programming", "Mathematics"],
  "tools": ["Python", "PyTorch"],
  "exams": ["JEE Main"],
  "courses": ["B.Tech CSE"],
  "relatedCareers": ["Data Scientist"],
  "stepCount": 5,
  "isDemo": true
}
```

`id` is the **slug** so it can be used directly in routes; `careerId` is the
numeric primary key for admin operations.

### `GET /api/careers/meta`

Public. Filter option lists for the explorer and admin forms.

```json
{
  "categories": [
    { "category_id": 1, "name": "Engineering", "slug": "engineering", "career_count": 12 }
  ],
  "streams": ["PCM", "PCB", "Commerce", "Arts", "Vocational", "Other"],
  "skills": [{ "skill_id": 1, "name": "Programming", "skill_type": "technical" }],
  "courses": [{ "course_id": 1, "name": "B.Tech CSE", "level": "UG", "duration_years": 4 }]
}
```

### `GET /api/careers/stats`

Public. Home-page counters computed from the database (never hard-coded).

```json
{
  "careerCount": 60,
  "roadmapCount": 60,
  "roadmapStepCount": 300,
  "collegeCount": 20,
  "examCount": 20,
  "scholarshipCount": 16,
  "categoryCount": 15,
  "matchingFactorCount": 5,
  "assessmentStepCount": 6
}
```

### `GET /api/careers/featured?limit=9`

Public. Lightweight items for the home page (`limit` 1–24, default 9).

### `GET /api/careers/compare?slugs=ai-engineer,data-scientist`

Public (optional session). 1–3 comma-separated slugs. If the caller has a
profile, each item gains `matchScore`, `scoreBand` and `matchDetails`;
otherwise those are `null`.

```json
{
  "items": [
    {
      "slug": "ai-engineer",
      "title": "AI Engineer",
      "matchScore": 91.4,
      "scoreBand": "Excellent",
      "matchDetails": { "stream": 25, "interests": 22, "skills": 25, "goal": 13, "marks": 6.4 },
      "…": "career fields"
    }
  ]
}
```

### `POST /api/careers/switch`

Public (optional session). Analyses skill transfer into a target career in **two modes**:
1. **Career-to-career:** `{ "currentSlug": "software-engineer", "targetSlug": "data-scientist" }`
2. **Current skill set:** `{ "currentSkills": ["Python", "SQL", "Statistics"], "targetSlug": "data-scientist" }`

When `currentSkills` is supplied, the response omits `current` and returns `currentSkills[]` plus `backupCareers[]` matched by shared skills.

```json
{ "currentSlug": "software-engineer", "targetSlug": "data-scientist" }
```

```json
{
  "current": { "slug": "software-engineer", "title": "Software Engineer", "category": "Technology" },
  "target": {
    "slug": "data-scientist",
    "title": "Data Scientist",
    "category": "Data Science",
    "salary": "₹9L – ₹28L",
    "eligibility": "…",
    "qualifications": "…",
    "exams": ["CUET UG", "JEE Main"],
    "courses": ["B.Sc Data Science"],
    "roadmap": { "roadmapId": 11, "title": "Data Scientist roadmap" },
    "matchScore": 100
  },
  "transferableSkills": ["Programming", "Analytical Thinking", "SQL"],
  "missingSkills": ["Mathematics", "Research"],
  "otherSkills": ["Problem Solving", "Teamwork", "JavaScript", "Git"]
}
```

Unknown slug → `404`.

### `GET /api/careers/:slug/backup?limit=6`

Public (optional session). Careers linked through `career_related` plus shared
skills, ordered by skill overlap.

```json
{
  "career": { "slug": "ai-engineer", "title": "AI Engineer" },
  "items": [
    {
      "id": "data-scientist",
      "slug": "data-scientist",
      "title": "Data Scientist",
      "category": "Data Science",
      "salary": "₹9L – ₹28L",
      "salaryMin": 9,
      "salaryMax": 28,
      "growth": "Very High",
      "difficulty": "High",
      "minimumMarks": 70,
      "sharedSkillCount": 4,
      "sharedSkills": ["Programming", "SQL", "Statistics"],
      "matchScore": 88.2,
      "scoreBand": "Excellent"
    }
  ]
}
```

### `GET /api/careers/:slug`

Public (optional session). Full detail, roadmap summary and — when the caller
has a profile — the live compatibility breakdown.

Adds to the card shape:

```json
{
  "saved": true,
  "matchScore": 91.4,
  "scoreBand": "Excellent",
  "matchDetails": { "stream": 25, "interests": 22, "skills": 25, "goal": 13, "marks": 6.4 },
  "matchReasons": ["…"],
  "personalReason": "…",
  "roadmap": { "roadmapId": 8, "title": "AI Engineer roadmap", "description": "…" }
}
```

---

## 7. Recommendations

### `POST /api/recommendations/preview`

Public. Runs the deterministic 100-point engine without saving anything.
Used by the assessment wizard for guests and the home-page match preview.

```json
{
  "name": "Guest",
  "education": "12th",
  "stream": "PCM",
  "marks": 88,
  "careerGoal": "Technology",
  "entranceExam": "JEE Main",
  "interests": ["Technology", "Mathematics"],
  "skills": ["Problem Solving", "Logical Reasoning"],
  "priorities": ["Growth"],
  "workPreferences": ["Remote"],
  "limit": 12
}
```

Response `200`:

```json
{
  "profile": { "…": "normalised profile" },
  "results": [
    {
      "id": "ai-engineer",
      "slug": "ai-engineer",
      "title": "AI Engineer",
      "matchScore": 91.4,
      "scoreBand": "Excellent",
      "matchDetails": { "stream": 25, "interests": 22, "skills": 25, "goal": 13, "marks": 6.4 },
      "matchReasons": ["…"],
      "personalReason": "…"
    }
  ],
  "preview": true
}
```

Engine weights: **stream 25, interests 25, skills 25, goal & preferences 15,
marks 10**. Identical input always produces the identical ranking; the title is
the final tie-break.

### `GET /api/recommendations/latest`

**Auth required.** Latest stored assessment + recommendations. `404` if the
user has never submitted one. Same shape as `GET /api/assessments/:id`.

---

## 8. Assessments

All assessment routes require authentication and only expose the caller's own
records (a different user's id returns `404`, not `403`, to avoid leaking
existence).

### `POST /api/assessments`

Saves the profile, runs the engine, and atomically stores the assessment, its
answers and the **top 10** recommendations.

```json
{
  "name": "Demo Student",
  "email": "demo@avenza.test",
  "education": "12th",
  "stream": "PCM",
  "marks": 88,
  "careerGoal": "Technology",
  "entranceExam": "JEE Main",
  "interests": ["Technology", "Mathematics"],
  "skills": ["Problem Solving", "Logical Reasoning"],
  "priorities": ["Growth"],
  "workPreferences": ["Remote"]
}
```

Response `201`:

```json
{
  "assessmentId": 5,
  "submittedAt": "2026-12-12T10:00:00.000Z",
  "profile": { "…": "saved profile" },
  "results": [{ "…": "full career detail + matchScore/scoreBand/matchDetails" }]
}
```

### `GET /api/assessments`

History summary, newest first.

```json
{
  "items": [
    {
      "assessmentId": 5,
      "submittedAt": "2026-12-12T10:00:00.000Z",
      "engineVersion": "rule-v2",
      "source": "assessment",
      "recommendationCount": 10,
      "averageScore": 71.4,
      "bestScore": 91.4,
      "topCareer": "AI Engineer"
    }
  ],
  "total": 1
}
```

### `GET /api/assessments/:id`

Stored result with the frozen profile snapshot (`historical: true`).

### `GET /api/assessments/:id/answers`

```json
{
  "items": [
    { "question_key": "stream", "answer_value": "PCM" },
    { "question_key": "interest", "answer_value": "Technology" }
  ]
}
```

These rows are intentionally raw snake_case; the history UI groups them by
`question_key`.

---

## 9. Saved careers

**Auth required** for all routes.

### `GET /api/saved-careers`

```json
{
  "items": [
    {
      "id": "ai-engineer",
      "slug": "ai-engineer",
      "careerId": 8,
      "title": "AI Engineer",
      "category": "Artificial Intelligence",
      "description": "…",
      "salary": "₹10L – ₹30L",
      "salaryMin": 10,
      "salaryMax": 30,
      "growth": "Very High",
      "difficulty": "High",
      "minimumMarks": 75,
      "requiredSkills": ["Programming", "Mathematics"],
      "stepCount": 5,
      "matchScore": 91.4,
      "personalReason": "Strong interest in AI and mathematics.",
      "savedAt": "2026-12-10T09:00:00.000Z"
    }
  ],
  "total": 1
}
```

### `GET /api/saved-careers/count`

```json
{ "total": 2 }
```

### `POST /api/saved-careers`

```json
{ "slug": "ai-engineer", "personalReason": "Strong interest in AI" }
```

`201` → `{ "saved": true, "slug": "ai-engineer" }`. Saving twice is idempotent
(the composite primary key prevents duplicates). Unknown slug → `404`.

### `DELETE /api/saved-careers/:slug`

→ `{ "saved": false, "slug": "ai-engineer" }`. Not saved → `404`.

### `DELETE /api/saved-careers`

Clears all bookmarks for the caller → `{ "cleared": 2 }`.

---

## 10. Roadmaps

### `GET /api/roadmaps/:slug`

Public (optional session). The `completed` flags are the caller's own progress
when signed in, otherwise all `false`.

```json
{
  "career": { "career_id": 8, "slug": "ai-engineer", "title": "AI Engineer" },
  "roadmap": { "roadmap_id": 8, "title": "AI Engineer roadmap", "description": "…" },
  "steps": [
    {
      "id": 36,
      "stepNo": 1,
      "title": "Build programming foundations",
      "description": "…",
      "resource": "…",
      "activity": "…",
      "durationWeeks": 6,
      "completed": true
    }
  ],
  "completed": 2,
  "total": 5,
  "completionPct": 40
}
```

### `PUT /api/roadmaps/steps/:stepId`

**Auth required.** Marks one step complete or incomplete. The progress write is
wrapped in a transaction.

```json
{ "completed": true }
```

Response:

```json
{
  "stepId": 36,
  "completed": true,
  "completedSteps": 3,
  "totalSteps": 5,
  "completionPct": 60
}
```

### `GET /api/roadmaps/progress`

**Auth required.** Only roadmaps with at least one completed step.

```json
{
  "items": [
    {
      "careerSlug": "ai-engineer",
      "careerTitle": "AI Engineer",
      "totalSteps": 5,
      "completedSteps": 2,
      "completionPct": 40,
      "lastCompletedAt": "2026-12-10T09:00:00.000Z"
    }
  ],
  "total": 1
}
```

### `DELETE /api/roadmaps/:slug`

**Auth required.** Clears the caller's progress for that roadmap.

```json
{ "cleared": 5 }
```

---

## 11. Colleges

### `GET /api/colleges`

Public. Query: `q`, `state`, `city`, `type`
(`Government|Private|Deemed|Autonomous`), `course`, `minFee`, `maxFee`, `page`,
`limit` (default 12, max 60).

Items are camelCase: `collegeId, name, state, city, institutionType, feeMin,
feeMax, annualFeeMin, website, isDemo, notes, courses[], exams[]`.

### `GET /api/colleges/options`

Public. `{ states: [], cities: [], types: [], courses: [{ course_id, name, level }] }` for filter menus. Course filtering uses the `course` query parameter.

### `GET /api/colleges/:id`

Public. Raw joined row including the full course list with per-course annual
fee, seats and linked entrance exams (snake_case).

---

## 12. Entrance exams

### `GET /api/exams`

Public. Query: `q`, `career` (career slug), `page`, `limit` (default 20, max
100).

Items: `examId, name, fullName, website, eligibility, description, careerCount,
careers[]`.

### `GET /api/exams/:id`

Public. Raw joined row with linked careers (snake_case).

---

## 13. Scholarships

### `GET /api/scholarships`

Public (optional session). Query: `q`, `level`, `stream`, `category`,
`verified=true|false`, `minAmount`, `page`, `limit` (default 12, max 60).

Items: `scholarshipId, name, provider, category, educationLevel, stream,
eligibility, amount, isVerified, officialUrl, notes, eligibleCourses[], saved`.

### `GET /api/scholarships/options`

Public. `{ levels, streams, categories }`.

### `GET /api/scholarships/saved`

**Auth required.**

```json
{
  "items": [
    {
      "scholarshipId": 1,
      "name": "…",
      "provider": "…",
      "category": "Merit",
      "educationLevel": "UG",
      "amount": 50000,
      "isVerified": true,
      "officialUrl": "…",
      "savedAt": "2026-12-10T09:00:00.000Z",
      "saved": true
    }
  ],
  "total": 1
}
```

### `POST /api/scholarships/saved/:id`

**Auth required.** → `{ "saved": true, "scholarshipId": 1 }`. Unknown id → `404`.

### `DELETE /api/scholarships/saved/:id`

**Auth required.** → `{ "saved": false, "scholarshipId": 1 }`.

### `GET /api/scholarships/:id`

Public (optional session). Detail with structured `courses[]`, `saved` flag.

---

## 14. Budget planner

### `POST /api/budgets/preview`

Public. No database writes. Returns the same maths as a saved plan, computed
through the stored function `fn_remaining_budget`.

```json
{
  "durationYears": 4,
  "items": [
    { "itemType": "tuition", "amount": 150000, "frequency": "annual" },
    { "itemType": "hostel", "amount": 90000, "frequency": "annual" },
    { "itemType": "travel", "amount": 2000, "frequency": "monthly" },
    { "itemType": "books", "amount": 12000, "frequency": "one_time" },
    { "itemType": "scholarship", "amount": 50000, "frequency": "annual" }
  ]
}
```

`itemType` ∈ `tuition, hostel, travel, books, living, other, scholarship`.
`frequency` ∈ `annual, monthly, one_time`. Monthly is multiplied by 12. Annual
is multiplied by `durationYears`. One-time is added once.

```json
{
  "durationYears": 4,
  "annualCost": 264000,
  "oneTimeCost": 12000,
  "annualAssistance": 50000,
  "oneTimeAssistance": 0,
  "totalCourseCost": 1068000,
  "totalAssistance": 200000,
  "remainingExpense": 868000
}
```

The `scholarship` item type reduces the remaining expense; it never makes it
negative.

### `GET /api/budgets`

**Auth required.** Saved plans (newest first) with their items. Fields are
snake_case: `plan_id, plan_name, course_name, duration_years, annual_cost,
one_time_cost, annual_assistance, one_time_assistance, total_course_cost,
total_assistance, remaining_expense, items[]`.

### `POST /api/budgets`

**Auth required.**

```json
{
  "planName": "B.Tech CSE — 4 Year Plan",
  "courseName": "B.Tech Computer Science",
  "durationYears": 4,
  "items": [{ "itemType": "tuition", "amount": 150000, "frequency": "annual" }]
}
```

`201` → the saved plan with `plan_id` and computed totals. Plan name 2–120
chars, duration 0.5–10 years, 1–20 items.

### `GET /api/budgets/:id`

**Auth required.** The caller's plan with items. Another user's id → `404`.

### `PUT /api/budgets/:id`

**Auth required.** Same body as create. Replaces all items in one transaction.

### `DELETE /api/budgets/:id`

**Auth required.** → `{ "deleted": true }`.

---

## 15. Admin

Every `/api/admin/*` route requires **both** a session and the `admin` role.
Write operations are additionally audited by database triggers.

### `GET /api/admin/stats`

```json
{
  "stats": {
    "total_users": 3,
    "total_students": 2,
    "total_careers": 60,
    "total_categories": 15,
    "total_colleges": 20,
    "total_exams": 20,
    "total_scholarships": 16,
    "total_assessments": 1,
    "total_recommendations": 5,
    "total_saved_careers": 3,
    "total_completed_steps": 3
  },
  "recentLogs": [
    {
      "log_id": 1,
      "actor_user_id": 2,
      "actor_name": "AVENZA Admin",
      "action": "UPDATE",
      "table_name": "careers",
      "record_id": "8",
      "details": { "title": "AI Engineer" },
      "created_at": "2026-12-12T10:00:00.000Z"
    }
  ]
}
```

`details` is a **JSON object** (MySQL JSON column), not a string. The UI
formats it into a readable line.

### `GET /api/admin/audit-logs?page=1&limit=20`

Paginated audit trail: `{ items, total, page, limit, pages }`.

### `GET /api/admin/options`

Reference data for admin forms: `categories, streams, skills, courses, exams,
interests`.

### Careers

| Method | Path | Body / result |
|--------|------|---------------|
| GET | `/admin/careers?q=&page=&limit=` | paginated camelCase list |
| POST | `/admin/careers` | create → `201` with the created career |
| GET | `/admin/careers/:id` | full career row incl. lists |
| PUT | `/admin/careers/:id` | update → updated career row |
| DELETE | `/admin/careers/:id` | `{ deleted, careerId }` (409/400 if referenced) |
| GET | `/admin/careers/:id/roadmap` | `{ roadmap, steps[] }` |
| PUT | `/admin/careers/:id/roadmap` | replace roadmap + steps |

Create/update career body:

```json
{
  "title": "Space Systems Engineer",
  "slug": "space-systems-engineer",
  "categoryId": 1,
  "description": "At least 20 characters describing the role.",
  "eligibility": "At least 10 characters.",
  "qualifications": "Suggested degree route.",
  "minimumMarks": 70,
  "salaryMin": 8,
  "salaryMax": 24,
  "durationYears": 4,
  "growth": "High",
  "difficulty": "High",
  "isDemo": true,
  "streams": ["PCM"],
  "skills": ["Programming"],
  "tools": ["MATLAB"],
  "interests": ["Technology"],
  "exams": ["JEE Main"],
  "courses": ["B.Tech Aerospace Engineering"],
  "related": ["aerospace-engineer"]
}
```

`slug` is auto-generated from the title when omitted and must match
`^[a-z0-9]+(-[a-z0-9]+)*$`.

### Categories

`GET /admin/categories`, `POST`, `PUT /:id`, `DELETE /:id`. Create returns
`{ categoryId }`; update returns `{ updated: true, categoryId }`; delete returns
`{ deleted: true, categoryId }`.

### Skills

`GET /admin/skills`, `POST`, `PUT /:id`, `DELETE /:id`. Skill type ∈
`technical, soft, domain`.

### Courses

`GET /admin/courses`, `POST`, `PUT /:id`, `DELETE /:id`. Body accepts
`{ name, level, durationYears }` where `level` ∈ `UG, PG, Diploma, Doctoral`.
Create returns `{ courseId }`; update returns `{ updated: true, courseId }`;
delete returns `{ deleted: true, courseId }`.

### Colleges

`GET /admin/colleges`, `GET /:id`, `POST`, `PUT /:id`, `DELETE /:id`. Body
accepts `courses: [{ courseId, annualFee, seats, examIds: [] }]`. The admin
console college form includes a multi-course & accepted-exam picker for
creating and editing college-course links.

### Exams

`GET /admin/exams`, `POST`, `PUT /:id`, `DELETE /:id`. Create returns
`{ examId }`.

### Scholarships

`GET /admin/scholarships`, `POST`, `PUT /:id`, `DELETE /:id`. Create returns
`{ scholarshipId }`. Body accepts `courseIds: []`.

---

## 16. curl walkthrough

```bash
BASE=http://127.0.0.1:5000/api

# 1. Log in and keep the cookie in a jar
curl -i -c cookies.txt -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"demo@avenza.test","password":"<YOUR_STUDENT_PASSWORD>"}'

# 2. Current session
curl -s -b cookies.txt "$BASE/auth/me"

# 3. Public catalogue, filtered and paginated
curl -s "$BASE/careers?stream=PCM&sort=salary&page=1&limit=5"

# 4. Guest recommendation preview
curl -s -X POST "$BASE/recommendations/preview" \
  -H "Content-Type: application/json" \
  -d '{
    "education":"12th","stream":"PCM","marks":88,
    "careerGoal":"Technology","entranceExam":"JEE Main",
    "interests":["Technology","Mathematics"],
    "skills":["Problem Solving","Logical Reasoning"],
    "priorities":["Growth"],"workPreferences":["Remote"]
  }'

# 5. Save a career, then list saved careers
curl -s -b cookies.txt -X POST "$BASE/saved-careers" \
  -H "Content-Type: application/json" \
  -d '{"slug":"ai-engineer"}'
curl -s -b cookies.txt "$BASE/saved-careers"

# 6. Mark a roadmap step complete (step 36 = AI Engineer step 1)
curl -s -b cookies.txt -X PUT "$BASE/roadmaps/steps/36" \
  -H "Content-Type: application/json" -d '{"completed":true}'

# 7. Budget preview
curl -s -X POST "$BASE/budgets/preview" \
  -H "Content-Type: application/json" \
  -d '{"durationYears":4,"items":[{"itemType":"tuition","amount":150000,"frequency":"annual"}]}'

# 8. Admin (use the admin cookie jar)
curl -s -c admin.txt -X POST "$BASE/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@avenza.test","password":"<YOUR_ADMIN_PASSWORD>"}'
curl -s -b admin.txt "$BASE/admin/stats"
```

### Bearer token (no cookies)

The login response does **not** expose the token. For scripted bearer access,
read it from the cookie jar or sign one with the same `JWT_SECRET`; the smoke
test simply reuses the cookie jar.

```bash
TOKEN=$(awk '/avenza_token/ {print $7}' cookies.txt)
curl -s -H "Authorization: Bearer $TOKEN" "$BASE/auth/me"
```

---

## 17. Endpoint index

| Method | Path | Auth |
|--------|------|------|
| GET | `/health` | public |
| POST | `/auth/register` | public |
| POST | `/auth/login` | public |
| POST | `/auth/logout` | public |
| GET | `/auth/me` | user |
| GET | `/profile` | user |
| PUT | `/profile` | user |
| GET | `/careers` | public |
| GET | `/careers/meta` | public |
| GET | `/careers/stats` | public |
| GET | `/careers/featured` | public |
| GET | `/careers/compare` | public |
| POST | `/careers/switch` | public |
| GET | `/careers/:slug/backup` | public |
| GET | `/careers/:slug` | public |
| POST | `/recommendations/preview` | public |
| GET | `/recommendations/latest` | user |
| GET | `/assessments` | user |
| POST | `/assessments` | user |
| GET | `/assessments/:id` | user |
| GET | `/assessments/:id/answers` | user |
| GET | `/saved-careers` | user |
| GET | `/saved-careers/count` | user |
| POST | `/saved-careers` | user |
| DELETE | `/saved-careers` | user |
| DELETE | `/saved-careers/:slug` | user |
| GET | `/roadmaps/progress` | user |
| PUT | `/roadmaps/steps/:stepId` | user |
| DELETE | `/roadmaps/:slug` | user |
| GET | `/roadmaps/:slug` | public |
| GET | `/colleges` | public |
| GET | `/colleges/options` | public |
| GET | `/colleges/:id` | public |
| GET | `/exams` | public |
| GET | `/exams/:id` | public |
| GET | `/scholarships` | public |
| GET | `/scholarships/options` | public |
| GET | `/scholarships/saved` | user |
| POST | `/scholarships/saved/:id` | user |
| DELETE | `/scholarships/saved/:id` | user |
| GET | `/scholarships/:id` | public |
| POST | `/budgets/preview` | public |
| GET | `/budgets` | user |
| POST | `/budgets` | user |
| GET | `/budgets/:id` | user |
| PUT | `/budgets/:id` | user |
| DELETE | `/budgets/:id` | user |
| GET | `/admin/stats` | admin |
| GET | `/admin/audit-logs` | admin |
| GET | `/admin/options` | admin |
| GET/POST | `/admin/careers` | admin |
| GET/PUT/DELETE | `/admin/careers/:id` | admin |
| GET/PUT | `/admin/careers/:id/roadmap` | admin |
| GET/POST | `/admin/categories` | admin |
| PUT/DELETE | `/admin/categories/:id` | admin |
| GET/POST | `/admin/skills` | admin |
| PUT/DELETE | `/admin/skills/:id` | admin |
| GET/POST | `/admin/courses` | admin |
| PUT/DELETE | `/admin/courses/:id` | admin |
| GET/POST | `/admin/colleges` | admin |
| GET/PUT/DELETE | `/admin/colleges/:id` | admin |
| GET/POST | `/admin/exams` | admin |
| PUT/DELETE | `/admin/exams/:id` | admin |
| GET/POST | `/admin/scholarships` | admin |
| PUT/DELETE | `/admin/scholarships/:id` | admin |
| GET | `/ai/status` | public |
| GET/POST | `/ai/counsellor/conversations` | user |
| GET/DELETE | `/ai/counsellor/conversations/:id` | user |
| POST | `/ai/counsellor/conversations/:id/messages` | user (rate-limited) |
| POST | `/ai/recommendations/insights` | optional auth (rate-limited) |
| POST | `/ai/explain-match` | optional auth (rate-limited) |
| POST | `/ai/roadmaps/generate` | optional auth (rate-limited) |
| GET/POST | `/ai/roadmaps/saved` | user |
| DELETE | `/ai/roadmaps/saved/:id` | user |
| POST | `/ai/switch` | optional auth (rate-limited) |
| POST | `/ai/compare` | optional auth (rate-limited) |

---

## 18. Gemini AI Endpoints (`/api/ai/*`)

- `GET /api/ai/status`: Returns `{ enabled, configured, mode, provider, model, disclaimer, capabilities }`. Never exposes `GEMINI_API_KEY`.
- `GET/POST /api/ai/counsellor/conversations` & `GET/DELETE /api/ai/counsellor/conversations/:id`: Owner-isolated MySQL conversation history (`ai_conversations` + `ai_messages`).
- `POST /api/ai/counsellor/conversations/:id/messages`: Validates `{ message, careerSlug? }`, builds non-sensitive user profile context (`aiRepo.buildSafeUserContext`), calls `@google/genai` (or grounded fallback), and persists both messages transactionally.
- `POST /api/ai/recommendations/insights`: Preserves deterministic rule-v2 match scores while adding Zod-validated strengths, challenges, pathways, alternatives, and next steps.
- `POST /api/ai/explain-match`: Explains why `careerSlug` matches the user's calculated factors and missing skills without altering `matchScore`.
- `POST /api/ai/roadmaps/generate`, `GET/POST /api/ai/roadmaps/saved`, `DELETE /api/ai/roadmaps/saved/:id`: Generates validated personalized milestones from the base career roadmap and saves them transactionally into `ai_generated_roadmaps` + `ai_roadmap_steps`.
- `POST /api/ai/switch` & `POST /api/ai/compare`: Augments SQL transferable-skill switching and multi-career comparison with structured Gemini guidance or grounded fallback.
