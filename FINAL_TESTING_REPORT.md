# AVENZA — Final Testing & Quality Overhaul Report

- **Project Path:** `D:\Fee project`
- **Date:** 12 December 2026
- **Stack Verified:** React 19 + Vite v8.2.2 + Redux Toolkit + Framer Motion + Three.js · Express 5 + Node.js · MySQL 8.0.46 (`mysql2`) · Google Gemini (`@google/genai`, model `gemini-3.5-flash-lite`)

---

## 1. Test Coverage Matrix

| Feature Name | Test Performed | Expected Result | Actual Result | Status | Bug Identified | Fix Implemented | Retest Result |
|---|---|---|---|---|---|---|---|
| **3D Career Galaxy Animation** | Source & runtime lifecycle inspection (`CareerGalaxy3D.jsx`, `CareerGalaxy3D.css`) + Windows registry check (`MinAnimate`) | Continuous orbital rotation, readable non-overlapping labels, zero GPU stalls | Windows `MinAnimate=0` triggered `prefers-reduced-motion: reduce`, freezing galaxy at `t=0`; pills used `backdrop-filter: blur(10px)` over WebGL; `CLOUD & DEV` clipped central orb edge | **PASS (Logic & Build) / BLOCKED (Live Chrome FPS Watch)** | OS reduced-motion freeze at `t=0`, GPU blur readbacks, un-nulled RAF handle, orb label overlap | Added `0.35x` calm glide on reduced-motion, removed blur readbacks, `stopLoop()`, delta lerp, `minCenterClearance` | Lint/Build clean; live 60s Chrome visual run blocked on missing Chrome binary |
| **Hero Statistics Strip** | CSS layout inspection (`Home.css`) + screenshot visual review (`media_1797096515625_6cfff3fe.jpg`) | Centered consistent icons beside Roadmaps, 5 Factors, 6 Steps without double boxes | Telemetry cards had double nested borders & cramped spacing | **PASS (CSS/Build) / BLOCKED (Live Browser)** | Box-inside-box clutter making icons appear visually offset | Redesigned into horizontal hairline strip with flat `38×38` centered icon tiles | Build verified (`300ms`); live render pending manual browser refresh |
| **Homepage Sections & AI-Template Removal** | Page-by-page UI & copy audit (`Home`, `MatchPreview`, `RoadmapShowcase`, `Features`, `CTASection`) | Cohesive, product-grade dark navy UI without macOS dots, repetitive capsules, or internal filenames | Fake macOS traffic-light dots on `MatchPreviewSection`, `.eyebrow-pill` stamped on 30+ headers, tall stacked box-wall roadmap | **PASS (CSS/Build) / BLOCKED (Live Browser)** | AI-template clichés + bloated roadmap box stack | Replaced fake dots with live engine dot, replaced pill clutter with `.section-kicker`, rebuilt interactive track/milestone explorer (`RoadmapShowcase.jsx`) | `eslint` 0 warnings/errors; `vite build` clean |
| **CORS & Origin Guard** | Automated HTTP requests (`Origin`: `localhost:5173`, `localhost:4173`, `[::1]:5173`, `192.168.1.50:5173`, `https://untrusted.example`) | Dev local/preview/LAN origins succeed; untrusted origins blocked | Strict string list rejected `:4173`, `[::1]`, and LAN IPs with `Origin not allowed by CORS` (500 Error) | **PASS** | Hardcoded exact-match origin check threw generic 500 CORS error | Added `isAllowedOrigin()` allowing loopback/LAN origins in dev + clean `HttpError(403)` | `124/124` smoke suite verified all 4 dev origins (`200`) & untrusted block (`403`) |
| **Sub-Page Polish, Links & Skeleton Loaders** | Full JSX/CSS audit of 25+ pages + ESLint check | Consistent loading skeletons, clean copy, zero broken CTA links | Broken `#career-library` links on 404 & SavedCareers empty states; `"Change Demo Email"` label on Profile; internal DB phrasing across copy | **PASS (Lint/Build)** | Dead hash anchor navigation on empty states + spinner-only loading + demo wording | Created `CatalogSkeleton.jsx`, fixed links to `/careers`, updated Profile & sub-page copy | `npm run lint` 0 errors, `npm run build` 300ms |
| **Multi-Persona Career Recommendations** | Automated API assessment engine tests across 6 student personas (`PCM`, `PCB`, `Commerce`, `Humanities/Arts`, `Creative Design`, `Uncertain`) | Distinct, accurate top career pathways & valid scores for all 6 streams | All 6 personas returned distinct domain-matched top careers (`api-smoke-test.mjs`) | **PASS** | None | N/A | **6/6** persona checks passed in `test:api` |
| **Authentication, Duplicate Email & Isolation** | `POST /auth/register`, duplicate `409`, wrong login `401`, guest `401` on `/profile`, logout, cross-user read/delete isolation (`403/404`) | Strict cookie isolation, bcrypt password validation, zero cross-user leakage | Register `201`, duplicate `409`, bad password `401`, guest `401`, logout `200` + post-logout `401`, student 2 blocked cleanly | **PASS** | None | N/A | Passed cleanly in `test:api` |
| **Career Explorer, Details, Compare & Roadmaps** | Paginated catalogue (`60` careers), filters, `/careers/compare`, `/roadmaps/:slug`, step completion toggle, reset | Filtered SQL queries, 2–3 career matrix, MySQL progress persistence | All pagination, filter, compare, and MySQL step completion checks passed | **PASS** | None | N/A | Passed cleanly in `test:api` |
| **Colleges, Entrance Exams, Scholarships & Budget** | Catalogue filters, `minAmount=50000`, saved scholarship bookmark/remove, `POST /budgets/preview`, CRUD budget plan | Relational MySQL queries & `fn_remaining_budget` / `v_budget_summary` calculations | Filtered listings, bookmarking, and full CRUD budget plans succeeded | **PASS** | None | N/A | Passed cleanly in `test:api` |
| **Career Switch & Backup Careers** | `POST /careers/switch` (both career slug & skill array modes), `/careers/:slug/backup` | Transferable skills, missing skills, backup pathways via SQL skill mapping | Both modes & backup pathways returned exact overlapping skill sets | **PASS** | None | N/A | Passed cleanly in `test:api` |
| **Admin Dashboard CRUD & Audit Trail** | Student `403` guard + Admin CRUD across Careers, Roadmaps, Categories, Skills, Courses, Colleges, Exams, Scholarships + Audit Logs | Non-admins receive `403`; admin writes modify MySQL and populate `audit_logs` | Student blocked (`403`); full CRUD + roadmap persistence + paginated audit logs verified | **PASS** | None | N/A | Passed cleanly in `test:api` |
| **MySQL Schema, Views, Procedures, Triggers & ACID** | Direct `mysql2` execution against `avenza_db` | 12 views, 3 functions, IN/OUT/INOUT procedures, cursor loop, rollback demo, trigger `SQLSTATE 45000`, `EXPLAIN` index usage | Every construct executed cleanly (`v_career_details` 60, `pct=40`, `rem=380000`, `Excellent`, cursor 60 rows, `SQLSTATE 45000` triggered, `EXPLAIN ref`) | **PASS** | None | N/A | Verified against live MySQL 8.0.46 (`avenza_db`) |
| **Google Gemini AI (Mocked Contract & Fallback)** | `npm run test:ai` unit test suite (`11` tests) | 401/403/429/404/Timeout handling, malformed JSON rejection, `<4` step validation, deterministic fallback recovery | All 11 unit & error/schema-validation tests passed | **PASS** | None | N/A | **11/11** passed in `test:ai` |
| **Google Gemini AI (Live Configured API)** | Authenticated requests against `/api/ai/*` (`gemini-3.5-flash-lite`) via `test:api` | Live model chat turn, MySQL conversation + roadmap persistence, deterministic `matchScore` preservation, ownership isolation, `429` rate limiting | `/api/ai/status` `mode: live`; chat turn returned live `gemini` mode; Explain/Insights/Switch/Compare/Generate+Save Roadmap persisted; `429` burst enforced | **PASS** | None | N/A | **26/26** AI API/live checks passed in `test:api` |
| **Responsive Viewports (`360px`–`1920px`) & Lighthouse** | Chrome DevTools MCP (`browser` subagent) + Edge presence check | Automated screenshots, console/network audit, responsive viewport pass | `chrome_devtools` could not connect (`DevToolsActivePort ENOENT`; Google Chrome not installed on host, only Edge `msedge.exe` present) | **BLOCKED** | Chrome DevTools automation unavailable in environment | Applied responsive CSS fixes (`CareerResults`, `catalog-pages`, `ui.css`, `RoadmapShowcase`, `AiCounsellor`) | Requires manual inspection in Edge/Chrome via `FINAL_TESTING_GUIDE.md` |

---

## 2. MCP Tools Used & Environment Limitations
- **Mobbin MCP (`list_resources(ServerName: 'Mobbin')`)**: Invoked directly; returned `calling "initialize": sending "initialize": Unauthorized` (no Mobbin API authentication configured in workspace).
- **Chrome DevTools Browser Subagent (`chrome_devtools`)**: Invoked twice; returned `BLOCKED` (`ENOENT: open C:\Users\Ojas\AppData\Local\Google\Chrome\User Data\DevToolsActivePort`). Registry/path checks confirmed Google Chrome (`chrome.exe`) is not installed on this machine (`msedge.exe` is installed). Therefore, automated live-DOM screenshots, Lighthouse scoring, and post-edit interactive Chrome clicks could **not** run via automation.
- **Web Design Research Tool (`search_web`)**: Executed live design research across **Linear, Raycast, Perplexity, Roadmap.sh, CareerExplorer, Coursera, Notion, Framer, LinkedIn, Duolingo, and ChatGPT** to guide spacing, surface layering, assessment flow, roadmap progression, skeleton loading, and AI empty-state improvements.

---

## 3. Commercial Design References & Improvements Applied
Based on the design patterns studied:
- **Linear & Raycast (Surface Layering, Restraint, Tracking):** Removed repetitive glowing borders, fake macOS window traffic-light dots (`MatchPreviewSection.jsx`), and ~30 bordered capsule `.eyebrow-pill` headings, replacing them with clean `.section-kicker` monospace labels (`index.css`), subtle hairline dividers, and consistent flat surface hierarchy.
- **Roadmap.sh & Coursera (Structured Pathway Exploration):** Redesigned [RoadmapShowcase.jsx](file:///D:/Fee%20project/avenza/src/components/home/RoadmapShowcase.jsx) from a stacked wall of nested cards into a split **Track Selector Rail + Horizontal Stage Stepper + Focused Milestone Inspector** showing practical deliverables and study resources from MySQL; upgraded dashboard step rows in [RoadmapProgress.jsx](file:///D:/Fee%20project/avenza/src/pages/Dashboard/RoadmapProgress.jsx).
- **Notion, Perplexity & CareerExplorer (Clarity, Empty States & Skeletons):** Built reusable [CatalogSkeleton.jsx](file:///D:/Fee%20project/avenza/src/components/ui/CatalogSkeleton.jsx) shimmer loaders for catalogue, roadmap, comparison, career detail, and assessment history views; replaced internal engineering jargon (`careerMatcher.js`, `Change Demo Email`, `stored in MySQL`, `httpOnly session`) on public screens with natural user-facing language; linked inline recommendation comparison directly to `/careers/compare`.

---

## 4. 3D Career Galaxy Root Cause Analysis
1. **OS Reduced-Motion Freeze:** Windows had `HKCU\Control Panel\Desktop\WindowMetrics\MinAnimate = 0`, causing Chromium browsers to report `(prefers-reduced-motion: reduce)` as `true`. `CareerGalaxy3D.jsx` previously froze `delta = 0` and aborted `requestAnimationFrame` completely at `t = 0`. Updated to maintain continuous calm `0.35x` ambient orbital rotation without pulse scaling or cursor wobble when reduced-motion matches.
2. **GPU Compositor Stalls:** `.galaxy-node-pill` used `backdrop-filter: blur(10px)` directly over the 60fps WebGL canvas and `.galaxy-ambient-aura` animated a CSS `filter: blur(56px)` layer behind it. Removed both blur passes in favor of crisp semi-opaque pill surfaces and pre-feathered radial gradient lighting.
3. **Loop & Label Stability:** Fixed un-nulled `animationFrameId` on pause via `stopLoop()`, switched label & pointer interpolation to frame-rate-independent exponential decay, cached DOM transform/style strings to avoid per-frame allocations, and added `minCenterClearance` radial projection clamping so labels orbit outside the central orb.

---

## 5. Verification Results (Distinguished Clearly)

### A. Frontend Automated Checks (Post-Final-Edit)
- **ESLint (`cd avenza && npm run lint`):** **PASS** — `0 errors, 0 warnings`.
- **Vite Production Build (`cd avenza && npm run build`):** **PASS** — Vite v8.2.2 built `2361` modules cleanly in `300ms`.

### B. Backend & CORS Automated Checks (`server/scripts/api-smoke-test.mjs`)
- **Result:** **124/124 checks PASSED** against running Express server (`http://127.0.0.1:5000/api`) + MySQL 8.0.46 (`avenza_db`).
- Covers CORS dev origins (`localhost:5173`, `localhost:4173`, `[::1]:5173`, `192.168.1.50:5173` -> `200`; `https://untrusted.example` -> `403`), guest `401`, auth duplicate email `409` / wrong password `401`, **all 6 student personas**, full CRUD for saved careers/roadmaps/budgets/scholarships, admin CRUD & audit logs, cross-user isolation (`404`), and AI rate limiting (`429`).

### C. Mocked AI Unit Tests (`server/scripts/ai-unit-test.mjs`)
- **Result:** **11/11 PASSED** (pure unit tests simulating 401/403/429/404/timeout errors, invalid JSON, `<4` roadmap steps, and fallback recovery without external API calls).

### D. Live Gemini AI API Verification (Included in `test:api`)
- **`GET /api/ai/status`:** Returned `200 OK` (`enabled: true`, `configured: true`, `mode: "live"`, `model: "gemini-3.5-flash-lite"`, zero secrets leaked).
- **Live Model Generation:** Verified `Live Gemini configured key returned gemini mode on chat turn` plus MySQL persistence across `ai_conversations`, `ai_messages`, `ai_generated_roadmaps`, `ai_roadmap_steps`, `/ai/explain-match`, `/ai/recommendations/insights`, `/ai/switch`, and `/ai/compare`.

### E. Direct MySQL 8 Database Verification (`avenza_db`)
- **Clean Seed & User Row Counts Verified:** `users: 3`, `careers: 60`, `roadmap_steps: 300`, `colleges: 20`, `entrance_exams: 20`, `scholarships: 16`, `assessments: 1`, `saved_careers: 3`, `budget_plans: 1`.
- **SQL Views (12/12):** All 12 database views (`v_career_details` through `v_ai_usage_statistics`) queried cleanly with zero errors.
- **Stored Functions (3/3):** `fn_roadmap_completion_pct(2,5) -> 40`, `fn_remaining_budget(500000,120000) -> 380000`, `fn_score_band(86) -> Excellent`.
- **Stored Procedures & Cursor:** `IN` (`sp_careers_by_category('Artificial') -> 3 rows`), `OUT` (`sp_user_recommendation_history(1) -> 5`), `INOUT` (`sp_roadmap_progress -> 30.0%`), and Cursor (`sp_roadmap_completion_report(1) -> 60 rows`).
- **Triggers & Rollback:** `INSERT INTO career_related VALUES (1, 1)` raised custom `SQLSTATE 45000`; `CALL sp_demo_transaction_rollback(@rb_msg)` cleanly rolled back duplicate-rank partial assessment writes.
- **Index Execution Plans (`EXPLAIN`):** Verified `idx_careers_category` (`type: ref`) and `idx_ai_conv_user_updated` (`type: ref`).

### F. Security & Performance Checks
- **Security Verified:** HttpOnly cookie sessions, `bcrypt` hashing, parameterized `?` queries via `mysql2` pool, disabled `multipleStatements`, server-side role guards (`403` confirmed on admin endpoints for student token), Zod validation (`400` on invalid slugs/hours/steps), CORS + `originGuard`, rate limiters (`429`), zero credential leaks in `/api/ai/status` or error JSON.
- **Performance & Bundle:** Code-split route chunks (`three-core` `196.41 kB` gzip `52.18 kB`, route chunks `1.88–49.55 kB`); DPR capped at `1.75` and GPU blur compositing removed on 3D galaxy. Runtime FPS, memory leak soak test, and Lighthouse audit remain **BLOCKED** without Chrome DevTools MCP (`FINAL_TESTING_GUIDE.md` provides exact 60s Performance Monitor steps).

---

## 6. Remaining Limitations
1. **Manual Browser Visual Verification Needed:** Because Chrome (`chrome.exe`) is absent and `chrome_devtools` could not connect, live visual verification across `360px`–`1920px` viewports, Edge 60-second galaxy FPS smoothness, and interactive click-through in a real browser window remains unverified by automated tools and must be checked locally using `FINAL_TESTING_GUIDE.md`.
2. **Illustrative Academic & Salary Data:** Career salaries, college fees, exam metadata, and demo scholarships use illustrative project data unless explicitly flagged verified, as required for student demonstration safety.
3. **In-Memory Rate Limiters & Single-Token Session:** Suitable for local/single-instance evaluation; multi-instance horizontal scaling would require a shared Redis store.
4. **No Automated React UI Test Runner:** Frontend uses ESLint + Vite production build + manual UI checklist rather than Vitest/Playwright DOM specs.
