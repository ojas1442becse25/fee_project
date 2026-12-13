# AVENZA — Final End-to-End Manual Testing & Verification Guide

Use this step-by-step guide to start, verify, and demonstrate every frontend, backend, MySQL, and Gemini AI workflow in AVENZA before university evaluations (**FEE-II** and **DBMS**).

> **Security Note:** Never paste real database passwords, JWT secrets, or Gemini API keys into documentation or screenshots shown publicly. This guide uses placeholders (`<YOUR_MYSQL_USER>`, `<YOUR_GEMINI_API_KEY>`).

---

## 1. Startup Commands

### Step 1 — Verify MySQL & Environment Configuration
Ensure MySQL 8 is running locally with `avenza_db` loaded from `database/01_schema.sql` through `database/10_ai_migration.sql`.

Configure `D:\Fee project\server\.env` using `server/.env.example` as your template:

```env
NODE_ENV=development
PORT=5000
DB_HOST=127.0.0.1
DB_PORT=3306
DB_USER=<YOUR_MYSQL_USER>
DB_PASSWORD=<YOUR_MYSQL_PASSWORD>
DB_NAME=avenza_db
JWT_SECRET=<LONG_RANDOM_SECRET>
CLIENT_ORIGIN=http://127.0.0.1:5173,http://localhost:5173
GEMINI_API_KEY=
GEMINI_MODEL=gemini-3.5-flash-lite
```

### Step 2 — Start the Express Backend (`:5000`)

```powershell
cd "D:\Fee project\server"
npm run db:check
npm start
```

**Expected output:**
```
Connected to MySQL 8.0.x (database: avenza_db)
[avenza-api] MySQL 8.0.x connected (avenza_db)
[avenza-api] listening on http://127.0.0.1:5000 (development)
```

### Step 3 — Start the React + Vite Frontend (`:5173`)

Open a second terminal:

```powershell
cd "D:\Fee project\avenza"
npm run dev
```

Open Chrome at **`http://localhost:5173`**.

### Step 4 — Automated Pre-Demo Verification Commands

```powershell
# Frontend lint (must finish with 0 errors and 0 warnings) & production bundle
cd "D:\Fee project\avenza"
npm run lint
npm run build

# Backend DB check, AI contract unit tests, and full MySQL+API smoke suite
# (Make sure `npm start` is listening on port 5000 before running `test:api`)
cd "D:\Fee project\server"
npm run db:check
npm run test:ai
npm run test:api
```

---

## 2. Test Account Setup (Zero Hardcoded Credentials)

1. **Create a Student Test Account via UI:**
   - Visit `http://localhost:5173/login` → click **Create Account** (Register tab).
   - Register a fresh test student (for example, `Test Student`, `student.qa@example.test`, and a strong test password you choose for this session).
   - **Expected:** Automatically signs in via HttpOnly cookie and redirects to `/dashboard`.
2. **Prepare an Administrator Test Account via MySQL:**
   - Either use the administrator account provisioned by your local seed script, or promote a freshly registered test account in MySQL Workbench (`avenza_db`):

```sql
USE avenza_db;

-- Promote an existing test user to admin role for local evaluation
UPDATE users
SET role_id = (SELECT role_id FROM roles WHERE role_name = 'admin')
WHERE email = '<YOUR_TEST_ADMIN_EMAIL>';
```

   - Sign in with your student account in a normal browser window and your admin account in a private/incognito Chrome window so session cookies stay isolated cleanly.

---

## 3. Feature-by-Feature Student Testing Workflow

### Test A — Homepage, 3D Career Galaxy, Hero Statistics & Preview
1. Navigate to `http://localhost:5173/`.
2. Observe the right-side **3D Career Galaxy** and **Hero Telemetry Strip** (`Roadmaps`, `5 Factors`, `6 Steps`).
3. Hover over **Explore** / **Discover** dropdown links in the header navbar.
4. Scroll slightly to **See how your career matches are calculated.** and switch between student sample tabs (**PCM · Tech**, etc.).

**Expected Results:**
- The 3D galaxy animates automatically on page load with no Play button required, smooth sphere & ring rotation, subtle cursor tilt, readable non-overlapping floating labels, and no visible pauses or resets.
- The three hero stat icons are vertically and horizontally centered inside square boxes with uniform card height and clean spacing below the hero into the scoring preview section.
- Toolbar displays human-friendly status (`Live Matching Preview · Connected` when backend is up, or `Offline Sample Preview · Demo Mode` if stopped) with zero source file paths.
- Navigation dropdown menus open centered beneath their parent button cleanly.

### Test B — Authentication, Invalid Login, Logout & Route Protection
1. Open `/login` while logged out and enter a wrong password.
2. Open `http://localhost:5173/dashboard` in an unauthenticated tab.
3. Sign in with valid credentials, refresh the page (`F5`), and verify session persistence.
4. Click **Logout** in the sidebar/navbar, then visit `/dashboard` again.

**Expected Results:**
- Invalid credentials display a clear inline alert (`HTTP 401` in Network) without refreshing or exposing stack traces.
- Unauthenticated access to `/dashboard` redirects to `/login`.
- Page reload while signed in keeps the authenticated dashboard active (`/api/auth/me` returns `200`).
- Logging out clears the session and blocks `/dashboard` until signed in again.

### Test C — Profile Editing & 6-Step Career Assessment
1. Visit `/dashboard/profile`, update Academic Stream, Marks, Career Goal, Interests, and Skills, and click **Save**.
2. Visit `/career-discovery` and complete all **6 steps** of the assessment.
3. Submit and inspect `/career-recommendations`.
4. Navigate to `/career-discovery`, choose a completely different stream/interest preset (e.g., PCB Healthcare vs PCM Engineering vs Commerce Finance), and submit a second assessment.

**Expected Results:**
- Profile changes persist across browser refresh.
- Recommendations reflect changed inputs deterministically (PCM + coding ranks technical/engineering careers highest; PCB + biology ranks medical/life-science careers highest).
- Every recommendation card shows its transparent 100-point factor breakdown (`Stream 25 + Interests 25 + Skills 25 + Goal 15 + Marks 10`).

### Test D — Saved Careers & Assessment History
1. On `/career-recommendations` or `/careers`, click **Save Career** on 2 careers.
2. Open `/dashboard/saved-careers` and refresh the page; remove one saved career.
3. Open `/dashboard/assessments` and inspect both past assessment attempts from Test C.

**Expected Results:**
- Saved careers stay persisted in MySQL across refreshes; deleting removes only the selected bookmark.
- Assessment History keeps earlier snapshots separately without overwriting previous scores when profile settings change.

### Test E — Career Explorer (`/careers`), Details (`/career/:slug`) & Roadmap Progress
1. Open `/careers`. Test search (`engineer`), Category dropdown, Stream dropdown, Sort, and pagination controls.
2. Click into `/career/ai-engineer` (or any career detail page).
3. Under the structured **Learning Roadmap**, check off Steps 1 and 2, verify completion percentage updates (`40%` for `2/5`), log out, log back in, and open `/dashboard/roadmaps`.

**Expected Results:**
- Catalogue lists 60 meaningful careers with working filters and pagination.
- Roadmap step toggles persist in MySQL across logout/login and calculate accurate completion percentages.

### Test F — Career Comparison (`/careers/compare`)
1. Open `/careers/compare`.
2. Select 2 or 3 distinct careers (e.g., Software Engineer, Data Scientist, UI/UX Designer).

**Expected Results:**
- Side-by-side matrix renders eligibility, required skills, qualifications, illustrative salary range, entrance exams, duration, and personal compatibility score cleanly on desktop and mobile (`scroll-x` table wrapper on small widths).

### Test G — College Finder, Entrance Exams & Scholarships
1. Open `/colleges`: filter by State, Institution Type, Course, and Fee ceiling; click a college card to inspect its detail modal.
2. Open `/exams`: filter/search Indian entrance exams (`JEE`, `NEET`, `CUET`, `CLAT`, `CAT`, `GATE`).
3. Open `/scholarships`: filter by education level, stream, minimum grant amount, and save a scholarship; verify saved status persists across refresh.

**Expected Results:**
- Filters update result grids via backend SQL queries cleanly without broken modals or clipped text; clearly distinguishes sample/illustrative entries from official portal links.

### Test H — Education Budget Planner (`/dashboard/budget`)
1. Open `/dashboard/budget`.
2. Enter course duration (`4`), annual tuition, hostel, travel, books, living costs, and annual scholarship assistance.
3. Click **Save Plan**, edit a cost item (`Put/Update`), refresh the browser, and delete the test plan.

**Expected Results:**
- Displays estimated annual net expense, multi-year total course cost, financial assistance deducted, and remaining estimated out-of-pocket total; saved plans reload cleanly from MySQL.

### Test I — Backup Careers & Career Switching (`/dashboard/career-switch`)
1. Open `/dashboard/career-switch`.
2. Select a Source Career (or manual current skill set) and a Target Career, then click analyze.

**Expected Results:**
- Displays overlapping transferable skills, missing target skills, backup alternative career matches with overlap metrics, and roadmap guidance sourced from MySQL skill relationships.

---

## 4. Administrator Testing Workflow

Sign in as your admin account in a private window:

1. **Access Control Check:** Visit `/dashboard/admin` with your normal **student** account first → verify redirect / `HTTP 403` on `/api/admin/*`.
2. **Admin Console (`/dashboard/admin`) Overview:** Confirm live aggregate counts (Total Users, Careers, Roadmap Steps, Colleges, Exams, Scholarships) appear.
3. **Careers & Roadmap CRUD:** Create a temporary career, edit its salary/description, open its **Roadmap** editor modal to adjust steps, verify it appears in `/careers`, and delete the temporary test career.
4. **Categories, Skills, Courses, Colleges, Exams, Scholarships Tabs:** Create, update, and remove one temporary test item cleanly (so live seed counts stay intact).
5. **Audit Logs Tab:** Open **Audit Logs** and verify timestamps, actor ID, table name, action (`INSERT`/`UPDATE`/`DELETE`), and record IDs match recent admin actions.

---

## 5. MySQL Persistence Verification Queries

Run these read-only queries in MySQL Workbench or CLI against `avenza_db` after finishing Student & Admin UI tests:

```sql
USE avenza_db;

-- 1. Verify base catalogue counts stay intact
SELECT
  (SELECT COUNT(*) FROM careers) AS career_count,
  (SELECT COUNT(*) FROM roadmap_steps) AS roadmap_step_count,
  (SELECT COUNT(*) FROM colleges) AS college_count,
  (SELECT COUNT(*) FROM entrance_exams) AS exam_count,
  (SELECT COUNT(*) FROM scholarships) AS scholarship_count;

-- 2. Verify recently registered user & 1:1 profile update
SELECT u.user_id, u.full_name, u.email, r.role_name,
       p.education_level, p.stream, p.marks, p.career_goal
FROM users u
JOIN roles r ON r.role_id = u.role_id
LEFT JOIN user_profiles p ON p.user_id = u.user_id
ORDER BY u.user_id DESC
LIMIT 5;

-- 3. Verify historical assessments & scored recommendations
SELECT * FROM v_assessment_history
ORDER BY submitted_at DESC
LIMIT 10;

-- 4. Verify saved careers, roadmap progress & budget summaries
SELECT * FROM v_user_roadmap_progress LIMIT 10;
SELECT * FROM v_budget_summary ORDER BY updated_at DESC LIMIT 10;

-- 5. Verify AI persistence tables & usage views
SELECT * FROM v_ai_conversation_summary ORDER BY updated_at DESC LIMIT 10;
SELECT * FROM v_ai_generated_roadmap_summary ORDER BY created_at DESC LIMIT 10;
SELECT * FROM v_ai_usage_statistics;

-- 6. Verify admin CRUD audit triggers populated audit_logs
SELECT log_id, actor_user_id, action, table_name, record_id, created_at
FROM audit_logs
ORDER BY log_id DESC
LIMIT 15;
```

---

## 6. Testing Google Gemini AI Features

1. Set `GEMINI_API_KEY=<YOUR_GEMINI_API_KEY>` and `GEMINI_MODEL=gemini-3.5-flash-lite` in `D:\Fee project\server\.env`, then restart `npm start` in `D:\Fee project\server`.
2. Visit `http://localhost:5000/api/ai/status` in your browser and confirm `"configured": true` and `"mode": "live"` (no key value is returned).
3. Test all 5 interactive AI experiences while logged in:
   - **AI Career Counsellor (`/ai-counsellor`)**: Create a new chat, click a suggested prompt or ask *"Compare Data Scientist vs AI Engineer for a 12th PCM student"*, refresh the page to confirm conversation history persists in `ai_conversations` / `ai_messages`, and test Delete Conversation.
   - **Explain My Match (`/career-recommendations` & `/career/:slug`)**: Click **Explain My Match** and verify grounded reasoning appears without modifying the deterministic `out of 100` compatibility score.
   - **AI Career Insights (`/career-recommendations`)**: Click **AI Career Insights** for cross-recommendation strength/gap/next-step guidance.
   - **Personalized AI Roadmap (`/career/:slug`)**: Under **AI Study Planner**, generate a custom weekly-hour roadmap and click **Save Personalized Roadmap** → confirm it appears in `/dashboard/roadmaps` while leaving the canonical 5-step catalogue roadmap unchanged.
   - **AI Compare Summary (`/careers/compare`) & Transition Guidance (`/dashboard/career-switch`)**: Generate AI explanations grounded in database facts and SQL skill-gap sets.
4. **Offline Fallback Check:** Clear `GEMINI_API_KEY=` in `server/.env`, restart the backend, verify `/api/ai/status` shows `"configured": false`, `"mode": "fallback"`, and repeat Explain My Match / AI Chat to verify clear fallback guidance without crashes.

---

## 7. Browser Performance, Console & Responsive Testing

### 7.1 Continuous 60-Second Galaxy & Animation Check
1. Open Chrome DevTools (`F12`) → **Performance Monitor** (`Ctrl+Shift+P` → `Show Performance monitor`).
2. Keep `/` visible at desktop (`1366x768` / `1440x900`) for **60 seconds**:
   - Observe **CPU usage**, **JS heap size** (must stay stable without monotonic climb), and **Frame rate** (no prolonged drops or mid-orbit jumps).
   - Move the pointer across the galaxy and leave it → confirm gentle tilt smoothly eases back to neutral.
3. Navigate `/` → `/careers` → `/` and resize the browser window → confirm the WebGL canvas resizes crisply and orbital motion continues without black frames or duplicated speed.
4. Verify `prefers-reduced-motion: reduce` (Chrome Rendering drawer → *Emulate CSS media feature prefers-reduced-motion: reduce*): galaxy stops orbiting automatically and renders cleanly statically.

### 7.2 Responsive Viewport & Zoom Checklist
Open Chrome Device Toolbar (`Ctrl+Shift+M`) and verify **zero unwanted horizontal scrollbar** (`document.documentElement.scrollWidth <= window.innerWidth` in DevTools Console) across all core routes (`/`, `/about`, `/features`, `/careers`, `/career/software-engineer`, `/careers/compare`, `/colleges`, `/exams`, `/scholarships`, `/career-discovery`, `/dashboard`, `/dashboard/budget`, `/dashboard/career-switch`, `/dashboard/admin`, `/ai-counsellor`, `/login`):

| Width / Mode | Target Environment | What to Verify |
|---|---|---|
| `360px` | Small Android mobile | Single-column grids, compact modal padding, readable chips, no clipping |
| `390px` | Standard iPhone/Android | Mobile navbar drawer, stacked hero stats, full-width primary buttons |
| `768px` | Tablet portrait | Two-column catalogue grid wrap, horizontal dashboard pill nav |
| `1024px` | Compact laptop | Balanced split hero, sidebar email ellipsis truncation, clean cards |
| `1366px` | Evaluation laptop | Crisp hero + scoring preview spacing above/around the fold |
| `1440px` | Standard desktop | Max-width container alignment, three telemetry stat boxes balanced |
| `1920px` | Large external monitor | Centered layout container without ultra-stretched hero columns |
| `80%` / `100%` / `125%` | Chrome zoom (`Ctrl` + `+/-`) | No overlapping navbar dropdowns, badge wrapping stays intact |

### 7.3 Console & Network Audit
- **DevTools Console:** Confirm zero `Uncaught Error`, `Warning`, WebGL context errors, or unhandled promise rejections across navigation.
- **DevTools Network:** Filter by `Fetch/XHR`; inspect `/api/*` requests and responses to confirm no `GEMINI_API_KEY`, DB credentials, or JWT strings ever appear in frontend JS payloads, `LocalStorage`, or JSON error responses.

---

## 8. Final FEE-II & DBMS Viva Demonstration Checklist

### Frontend Engineering-II (FEE) Checklist
- [ ] Backend (`:5000`) and Vite (`:5173`) running with clean `npm run lint` (0 warnings) and `npm run build`
- [ ] Homepage 3D Three.js Career Galaxy running smoothly with aligned hero stats & compact rhythm
- [ ] Live scoring preview section updating dynamically from profile tabs without internal code jargon
- [ ] React Hooks demonstrated in live features (`useState`, `useEffect`, `useRef`, `useMemo`, `useCallback`, custom hooks `useAuth`, `useCareerAssessment`, `useAiAction`)
- [ ] Redux Toolkit store (`configureStore`, `createSlice`, `useSelector`, `useDispatch`) & protected React Router nested routes
- [ ] Fetch API async states (loading spinners, empty states, error banner + retry) & Gemini UI integration

### Database Management Systems (DBMS) Checklist
- [ ] `npm run db:check` and `npm run test:api` passing cleanly against `avenza_db`
- [ ] ER Diagram & 3NF schema explanation (1:1 `users`↔`user_profiles`, 1:N `roadmaps`→`roadmap_steps`, M:N `career_skills`, `college_course_exams`, incremental `10_ai_migration.sql`)
- [ ] Joins (`INNER`, `LEFT`, `RIGHT`, `SELF`, `UNION` emulated full outer) & subqueries live in `08_viva_queries.sql`
- [ ] Views (`v_career_details`, `v_ai_usage_statistics`), Stored Functions (`fn_roadmap_completion_pct`, `fn_remaining_budget`, `fn_score_band`), Cursor Procedure (`sp_roadmap_completion_report`)
- [ ] Triggers (`audit_logs` + `SIGNAL SQLSTATE '45000'`), ACID Transactions (`withTransaction` + `09_transaction_demo.sql`), and `EXPLAIN` index plans ready to execute in MySQL Workbench
