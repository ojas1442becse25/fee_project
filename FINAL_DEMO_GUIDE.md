# AVENZA — Final Viva Demonstration Guide (FEE-II & DBMS)

Use this step-by-step script to present AVENZA cleanly in separate Frontend Engineering-II and Database Management Systems evaluations.

---

## Before Entering the Lab / Evaluation

Start MySQL 8, the Express API backend, and the Vite frontend:

```powershell
# Terminal 1 — Backend API (:5000)
cd "D:\Fee project\server"
npm run db:check
npm start

# Terminal 2 — Frontend Dev Server (:5173)
cd "D:\Fee project\avenza"
npm run dev
```

*(Optional)* To test live Gemini AI responses instead of AVENZA's grounded fallback, add your server key in `server/.env`:
```env
GEMINI_API_KEY=your_google_gemini_api_key
GEMINI_MODEL=gemini-3.5-flash-lite
```
Then restart Terminal 1 (`npm start`). Open `http://localhost:5173` in Chrome.

---

## Track A: Frontend Engineering-II (FEE) Viva (~8 Minutes)

### Demo Accounts
- **Student:** Register a fresh student account on `/login` or use your local seeded `demo@avenza.test` profile.
- **Admin:** Use your locally configured `admin@avenza.test` account (see `database/seed/careers.data.mjs` or promote a test user via `roles` in MySQL Workbench).

### Step-by-Step Walkthrough
1. **Home (`/`) & 3D Galaxy (`CareerGalaxy3D.jsx`)**:
   - Point out automatic orbital motion, depth opacity on career pills, live counts from `/api/careers/stats` (60 roadmaps, 5 factors, 6 steps), and `MotionConfig reducedMotion="user"` accessibility support.
2. **Navigation & Code Splitting (`App.jsx`, `Navbar.jsx`)**:
   - Open `Discover` / `Explore` dropdowns and show responsive mobile drawer (`Ctrl+Shift+M` -> 390px). Show `React.lazy()` route splitting.
3. **Guided Assessment & Explainable Results (`/career-discovery` -> `/career-recommendations`)**:
   - Mention Redux draft persistence (`useCareerAssessment.js`, `appSlice.js`).
   - On `/career-recommendations`: click **AI Career Insights** (`CareerResultsPage.jsx`) and **Explain My Match** on any card (`CareerCard.jsx`). Point out that the deterministic `matchScore` (`out of 100`) never changes; AI only adds grounded reasoning, using custom hook `useAiAction.js` (loading/error/retry/abort states).
4. **Career Detail & Personalized AI Roadmap (`/career/ai-engineer`)**:
   - Sign in as `demo@avenza.test`.
   - Toggle catalogue roadmap step completion (`PUT /api/roadmaps/steps/:stepId`), then scroll to **AI Study Planner**, set weekly hours + timeline, click **Generate AI Roadmap**, and click **Save Personalized Roadmap**. Open `/dashboard/roadmaps` (`RoadmapProgress.jsx`) to show both tracked catalogue progress and saved AI-generated roadmaps side by side.
5. **Compare & Career Switch + AI Counsellor (`/careers/compare`, `/dashboard/career-switch`, `/ai-counsellor`)**:
   - Compare 2–3 careers and click **Summarize Comparison with AI**.
   - Switch from Software Engineer to Data Scientist (`CareerSwitch.jsx`) -> show SQL skill gap + **Explain Transition with AI**.
   - Open `/ai-counsellor` (`AiCounsellor.jsx`) -> point out `useState`, `useEffect`, `useRef` (auto-scroll + input focus), `useMemo` (profile chips), `useCallback`, suggested prompts, formatted JSX replies, conversation history CRUD, Retry handling, and zero exposed API keys in browser Network/LocalStorage.
6. **Admin Console (`/dashboard/admin`)**:
   - Sign in as `admin@avenza.test` -> show Careers tab (+ Roadmap step modal), Categories/Skills/Courses tabs, College multi-course & exam picker, and paginated Audit Logs.

### Likely FEE Viva Questions to Highlight
- **Where is the Gemini API key stored?** Strictly in `server/.env` on Express — React only calls same-origin `/api/ai/*` via Fetch (`avenza/src/services/api.js`).
- **What React patterns power AI features?** `useAiAction.js` encapsulates `AbortController`, request sequence guards, loading, error, and `retry()`, while `appSlice.js` stores only shared `aiStatus` across components.

---

## Track B: Database Management Systems (DBMS) Viva (~8 Minutes)

### Verification & Script Commands
```powershell
# Confirm clean connection & automated DB/API tests
cd "D:\Fee project\server"
npm run db:check
npm run test:ai
npm run test:api
```

### Step-by-Step Walkthrough
1. **Normalized Schema (`database/01_schema.sql` + `database/10_ai_migration.sql`)**:
   - Explain **41 tables** across `users/profiles`, `careers/skills/categories`, `roadmaps`, `colleges/courses/exams`, `scholarships`, `budgets`, `audit_logs`, and incremental AI tables (`ai_conversations`, `ai_messages`, `ai_generated_roadmaps`, `ai_roadmap_steps`).
   - Show 1:1 (`users` ↔ `user_profiles`), 1:N (`ai_conversations` → `ai_messages`, `ai_generated_roadmaps` → `ai_roadmap_steps`), and M:N junction tables (`career_skills`, `college_course_exams`).
2. **Views, Functions, Procedures, Cursor (`03`–`05` SQL + `10_ai_migration.sql`)**:
   - Query `SELECT * FROM v_career_details WHERE slug = 'ai-engineer';`
   - Query `SELECT * FROM v_ai_conversation_summary;` & `SELECT * FROM v_ai_usage_statistics;`
   - Run `SELECT fn_roadmap_completion_pct(2, 5), fn_remaining_budget(500000, 120000), fn_score_band(84);`
   - Run `CALL sp_roadmap_completion_report(1);` (demonstrates `DECLARE CURSOR`, `LOOP`, `CONTINUE HANDLER FOR NOT FOUND`).
3. **Triggers & Validation (`06_triggers.sql`)**:
   - Show `audit_logs` populated by `trg_careers_after_update` (`@current_user_id`).
   - Demonstrate custom constraint error: `INSERT INTO career_related VALUES (1, 1);` triggers `SQLSTATE '45000'`.
4. **Transactions & ACID (`09_transaction_demo.sql` + `aiRepo.js`)**:
   - Show multi-table commit + rollback in `CALL sp_demo_transaction_rollback(@msg); SELECT @msg;`.
   - Highlight `aiRepo.appendConversationTurn` and `aiRepo.createGeneratedRoadmap` using `withTransaction` (`BEGIN` → parent + child inserts → `COMMIT`, or full `ROLLBACK` on error).
5. **Security & Indexing (`07_indexes.sql` + `EXPLAIN`)**:
   - Show parameterized `?` queries in `server/src/repositories/` (no raw user concatenation; Gemini has zero SQL access) and run `EXPLAIN SELECT career_id, title FROM careers WHERE category_id = 1;` (`idx_careers_category`) and `EXPLAIN SELECT * FROM ai_conversations WHERE user_id = 1 ORDER BY updated_at DESC;` (`idx_ai_conv_user_updated`).
