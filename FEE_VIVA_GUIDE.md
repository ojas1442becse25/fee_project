# FEE Viva Guide — AVENZA

> **Course:** Front End Engineering-II
> **Project:** AVENZA — Career Discovery & Pathway Intelligence
> **Frontend:** React 19 + Vite 8 (JavaScript only), React Router 7, Redux Toolkit 2, Framer Motion, Three.js, native CSS3, Fetch API
> **Backend:** Node.js + Express + MySQL 8 (`mysql2`), JWT in an httpOnly cookie, bcrypt
> **Database:** native SQL only — schema, seed, views, functions, procedures, triggers, indexes

This guide explains what was built, where each requirement lives in the code,
and how to demonstrate it. It also includes an honest limitations section. Do
not claim a feature is "verified" unless it is listed as tested in
`FINAL_TESTING_REPORT.md`.

---

## 1. What the project does

AVENZA helps a student:

1. Complete a 6-step **Career Discovery** assessment (background, marks,
   interests, strengths, goals, preferences).
2. Get a ranked, explainable list of career matches from a 100-point
   recommendation engine.
3. Explore **60 careers** with search, filters, sorting, pagination and
   detail pages.
4. Compare up to 3 careers, or plan a **career switch** (transferable vs
   missing skills).
5. Follow a **5-step roadmap** per career and track completion.
6. Browse **colleges, entrance exams and scholarships**, saving what matters.
7. Estimate the **full cost of a course** across all years and save budget
   plans.
8. Sign in securely; data persists in MySQL instead of the browser.

An **admin** can manage the catalogue (careers, colleges, exams, scholarships,
categories, skills) and inspect an audit trail.

---

## 2. Stack and why each piece exists

| Layer | Technology | Reason |
|-------|-----------|--------|
| UI library | React 19 | Component model, hooks, Suspense, lazy routes |
| Build tool | Vite 8 | Fast dev server, API proxy, code-split production build |
| Routing | React Router 7 | Nested layouts, protected routes, URL state |
| Global state | Redux Toolkit 2 | Session, workspace, guest draft; predictable updates |
| Animation | Framer Motion | Hero/section reveals + reduced-motion support |
| 3D hero | Three.js | Career galaxy (orbits, nodes, labels, particles) |
| Icons | lucide-react | Consistent icon set |
| Styling | Native CSS3 | Custom design tokens, grid/flex, media queries, no framework |
| HTTP | Fetch API | Native, promise-based, no Axios dependency |
| Server | Express | Small routing layer, middleware, central error handler |
| DB driver | mysql2/promise | Prepared statements + connection pool + transactions |
| Auth | bcrypt + jsonwebtoken | Password hashing (cost 12) + signed stateless session |
| Database | MySQL 8 | Relational model, views, routines, triggers, indexes |

There is **no TypeScript, no Next.js, no Tailwind, no ORM and no extra UI
framework**. SQL is written by hand.

---

## 3. Repository layout

```
D:\Fee project
├─ avenza\                     # React frontend
│  ├─ src\
│  │  ├─ components\           # layout, home, career, ui, auth
│  │  ├─ pages\                # route components (Home, Careers, Dashboard, …)
│  │  ├─ hooks\                # useAuth, useCareerAssessment, useSavedCareers, useDocumentTitle
│  │  ├─ services\             # api.js, assessmentService.js, guestStorage.js, recommendationService.js
│  │  ├─ store\                # store.js, appSlice.js (Redux Toolkit)
│  │  ├─ styles\               # tokens.css, catalog-pages.css
│  │  ├─ App.jsx               # route tree
│  │  └─ main.jsx              # store + session bootstrap + render
│  └─ vite.config.js           # /api proxy → 127.0.0.1:5000
├─ server\                     # Express API
│  ├─ src\
│  │  ├─ config\               # env.js, db.js (pool + transaction helper)
│  │  ├─ middleware\           # auth.js, security.js, error.js
│  │  ├─ routes\               # one router per resource + index.js
│  │  ├─ controllers\          # HTTP parsing / status codes
│  │  ├─ services\             # business rules, scoring, validation
│  │  ├─ repositories\         # SQL queries only
│  │  ├─ scripts\              # db-check
│  │  └─ app.js, server.js
│  └─ scripts\api-smoke-test.mjs
├─ database\                   # 01–09 SQL + seed generator + README
└─ docs\API.md
```

The server deliberately separates **route → controller → service → repository**:

- A controller never writes SQL.
- A repository never makes business decisions.
- A service never touches `req`/`res`.
- This makes the recommendation engine and validation unit-testable and keeps
  SQL in one place.

---

## 4. Running the project

```powershell
# 1. Database (from the project root; see database/README.md)
$mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
cmd /c "`"$mysql`" -u root -p --default-character-set=utf8mb4 < `"database\01_schema.sql`""
# …then 02 … 09 in order

# 2. Backend
cd server
npm install
Copy-Item .env.example .env   # set DB_PASSWORD and JWT_SECRET
npm run db:check
npm start                     # http://127.0.0.1:5000

# 3. Frontend (new terminal)
cd avenza
npm install
npm run dev                   # http://localhost:5173
```

Seeded local evaluation accounts (`demo@avenza.test`, `admin@avenza.test`, `second@avenza.test`) are initialized by `database/seed/build-seed.mjs`; see local setup or register a fresh student account via `/login`.

Vite proxies `/api` to `http://127.0.0.1:5000` with `changeOrigin: false`, so
the browser sees a **same-origin** API and the httpOnly cookie is sent without
CORS complications.

---

## 5. Route map (`avenza/src/App.jsx`)

Public routes inside `MainLayout`:

| Path | Component | Purpose |
|------|-----------|---------|
| `/` | `Home` | Hero + galaxy + feature sections |
| `/about`, `/features`, `/faq`, `/contact` | Static pages | Marketing |
| `/career-discovery` | `CareerDiscovery` | 6-step wizard |
| `/career-recommendations` | `CareerResultsPage` | Latest results |
| `/careers` | `CareersExplorer` | Search/filter/sort/paginate 60 careers |
| `/careers/compare` | `CompareCareers` | Compare up to 3 + AI summary |
| `/ai-counsellor` | `AiCounsellor` | Gemini AI career counsellor chat |
| `/career/:careerSlug` and `/careers/:careerSlug` | `CareerDetails` | Detail, roadmap, match, AI roadmap, backup |
| `/colleges` | `CollegesPage` | Catalogue |
| `/exams` | `ExamsPage` | Catalogue |
| `/scholarships` | `ScholarshipsPage` | Catalogue + save |
| `/login` | `Login` | Register/sign-in |

Protected (wrapped in `<ProtectedRoute />`):

| Path | Component |
|------|-----------|
| `/dashboard` | `DashboardHome` |
| `/dashboard/profile` | `ProfilePage` |
| `/dashboard/saved-careers` | `SavedCareers` |
| `/dashboard/roadmaps` | `RoadmapProgress` |
| `/dashboard/assessments` | `AssessmentHistory` |
| `/dashboard/budget` | `BudgetPlanner` |
| `/dashboard/career-switch` | `CareerSwitch` |
| `/dashboard/admin` | `AdminDashboard` (nested `adminOnly` guard) |

Redirects keep old URLs working (`/career` → `/career-discovery`, `/profile` →
`/dashboard/profile`, dashboard catalogue links → public catalogues).

`ProtectedRoute` reads `sessionStatus` and `isAdmin` from Redux. If the session
is still loading it shows a status message, if unauthenticated it navigates to
`/login` while remembering the attempted location, and if `adminOnly` is set
without the admin role it redirects to `/dashboard`.

---

## 6. Data flow and Redux

### Store shape (`src/store/appSlice.js`)

```js
{
  sessionStatus: 'loading' | 'guest' | 'authenticated',
  sessionError: null,
  user: null,               // { id, name, email, role }
  profile: null,            // saved assessment/profile
  saved: [],                // saved careers from API
  savedStatus: 'idle',
  history: [],              // assessment history
  historyStatus: 'idle',
  latestResults: null,      // latest recommendations
  guest: { draft, showDemo }, // ONLY unauthenticated local draft
  persistenceError: false,
  profileSaving: false
}
```

### Async flow

Redux Toolkit `createAsyncThunk` is used for every server mutation:

- `bootstrapSession()` → `GET /auth/me` before first render.
- `signIn`, `signUp`, `signOut`.
- `saveCareer`, `removeSavedCareer`, `clearSavedCareers`.
- `submitAssessment` (creates assessment, then reloads saved/history/latest).
- `saveProfile`.
- `loadWorkspace` uses `Promise.allSettled` so a failing panel (e.g. no
  recommendations yet) does not blank the whole dashboard.

`main.jsx` awaits `bootstrapSession()` **before** `root.render`, so a signed-in
user refreshing `/dashboard` never sees a login flash:

```js
await store.dispatch(bootstrapSession())
root.render(<Provider store={store}>…</Provider>)
```

### Selectors

Components never read `state.app.*` directly; they use exported selectors
(`selectUser`, `selectIsAuthenticated`, `selectSaved`, `selectDraft`,
`selectAssessmentComplete`, `selectLatestResults`, …). This keeps components
decoupled from the store shape.

### Guest draft middleware

`store.js` adds a tiny middleware that watches `state.app.guest` and writes it
to LocalStorage (`avenza_guest_v1`) only when it changes. LocalStorage stores
**only** the unauthenticated wizard draft and the "show sample" toggle. Old
keys that contained client-side credentials are deleted on migration, and the
code never reads a client hash as proof of identity.

---

## 7. Authentication flow

1. `POST /auth/login` or `/auth/register`.
2. Server verifies/creates the user (`bcrypt`, cost 12) and signs a JWT
   (`sub`, `role`, issuer `avenza-api`, 7-day expiry).
3. Server sets the token in the **httpOnly** `avenza_token` cookie. The JSON
   body contains only `{ user, profile }`.
4. `attachUser` middleware verifies the cookie (or `Authorization: Bearer …`)
   on every `/api` request and loads the current user from MySQL.
5. `requireAuth` blocks guests; `requireAdmin` additionally checks the role.
6. On logout the cookie is cleared server-side.

Why this design:

- A JWT in LocalStorage is readable by any injected script. httpOnly cookies
  mitigate XSS token theft.
- Looking the user up per request means a deactivated or deleted account loses
  access immediately.
- `SameSite=Lax` plus an origin guard on mutating requests mitigates CSRF for
  this single-origin app.

The React side reflects this: `ProtectedRoute` and the navbar use Redux state,
but the **server is the authority**. The admin UI check is only for UX; every
admin API call is role-guarded again.

---

## 8. The API client (`src/services/api.js`)

- One `request()` helper wraps native `fetch`.
- `credentials: 'include'` sends the cookie.
- JSON parsing is defensive; non-JSON errors still produce a readable message.
- Failures throw a typed `ApiError` with `status`, `field` and `details`.
- Named API groups (`authApi`, `careerApi`, `savedApi`, `adminApi`, …) keep
  components free of URL strings.
- Abort signals are supported for catalogue searches.

Components and Redux thunks call these wrappers only. There are no `fetch`
calls scattered through JSX and no simulated responses or placeholder buttons.

---

## 9. React concept map (what to point at in viva)

| Concept | Where | Why it matters |
|---------|-------|----------------|
| Function components | Every page/component | Modern React style |
| `useState` | `Login`, `BudgetPlanner`, `AdminDashboard`, catalogues | Local form/UI state |
| `useEffect` | data fetching in catalogues, `useDocumentTitle`, scroll reset | Side effects isolated from render |
| `useRef` | `CareerGalaxy3D` (Three.js objects), `CareerDiscovery` (scroll/focus), `MainLayout` | Persistent mutable values without re-render |
| `useMemo` | `useSavedCareers` saved-id `Set`, `CompareCareers`, `AiCounsellor` chips | Avoid recomputation |
| `useCallback` | `useAuth.logout`, `useSavedCareers.toggleSave`, `useAiAction`, `AiCounsellor` | Stable callbacks for async handlers |
| Custom hooks | `useAuth`, `useCareerAssessment`, `useSavedCareers`, `useAiAction`, `useDocumentTitle` | Reusable logic, thin components |
| `useReducer` (via RTK slice) | `appSlice.js` | Centralised predictable transitions |
| Redux Toolkit | `store.js`, `appSlice.js` | Global session/workspace state |
| `useSelector` / `useDispatch` | All connected components | Read/update global state |
| `createAsyncThunk` | `appSlice.js` | Async request lifecycle (`pending/fulfilled/rejected`) |
| React Router `BrowserRouter`, `Routes`, `Route` | `App.jsx` | Client-side routing |
| Nested routes + `<Outlet />` | `MainLayout`, `DashboardLayout` | Shared chrome |
| `NavLink` | `Navbar`, `DashboardLayout` | Active-link styling |
| `useNavigate`, `useLocation`, `useParams`, `useSearchParams` | Pages | Programmatic nav, deep links, filters |
| `Navigate` | redirects, `ProtectedRoute` | Declarative redirects |
| Route guards | `ProtectedRoute` | Auth + admin UX guard |
| `lazy` + `Suspense` | `App.jsx`, `MainLayout` | Route-level code splitting |
| `StrictMode` | `main.jsx` | Surfaces unsafe effects |
| `MotionConfig reducedMotion="user"` | `main.jsx` | Respect OS reduced-motion |
| Framer Motion `motion`, `AnimatePresence`, `useReducedMotion` | Hero, wizard, dashboard | Declarative animation |
| Controlled forms | Login, profile, budget, admin forms | React owns input value |
| List rendering with stable `key` | All tables/lists | Correct reconciliation |
| Conditional rendering | loading/error/empty states everywhere | Honest UX |
| Accessibility | skip link, `role="status"`, `aria-label`, focus management | Inclusive UI |
| Error boundaries at route level | Suspense fallback + error messages | Graceful failure |
| CSS Modules? | No — global CSS + BEM-like class names | Required plain CSS3 |
| Context API? | Replaced by Redux Toolkit | Single state solution |
| PropTypes/TS? | Not used (JavaScript requirement) | Validation is server-side |

> Note: the old project used React Context for auth. It was replaced by Redux
> Toolkit so async session state, saved careers and the wizard draft share one
> predictable store.

---

## 10. Feature-by-feature locations

| Feature | Frontend | Backend | SQL |
|---------|----------|---------|-----|
| 6-step assessment | `pages/CareerDiscovery`, `hooks/useCareerAssessment`, `components/career/*Step` | `POST /assessments`, `assessmentService` | `assessments`, `assessment_answers`, `recommendations` |
| Recommendation engine | `services/recommendationService.js` (offline fallback), results pages | `services/scoring.js` (authoritative) | normalised career/interest/skill tables |
| Career catalogue | `pages/Careers/CareersExplorer` | `GET /careers` | `v_career_details`, indexes |
| Career detail + match | `pages/CareerDetails` | `GET /careers/:slug` | `v_career_details` |
| Compare | `pages/Careers/CompareCareers` | `GET /careers/compare` | `detailsForSlugs` |
| Career switch | `pages/Dashboard/CareerSwitch` | `POST /careers/switch` | `career_skills`, `career_related` |
| Saved careers | `pages/Dashboard/SavedCareers`, `useSavedCareers` | `GET/POST/DELETE /saved-careers` | `saved_careers`, `v_saved_career_details` |
| Roadmaps | `pages/Dashboard/RoadmapProgress`, detail roadmap | `GET /roadmaps/:slug`, `PUT /roadmaps/steps/:id` | `roadmaps`, `roadmap_steps`, `user_roadmap_progress`, `v_user_roadmap_progress` |
| Assessment history | `pages/Dashboard/AssessmentHistory` | `GET /assessments`, `/:id`, `/:id/answers` | `v_assessment_history` |
| Colleges | `pages/Colleges/CollegesPage` | `GET /colleges` | `colleges`, `college_courses`, `v_college_course_details` |
| Exams | `pages/Exams/ExamsPage` | `GET /exams` | `entrance_exams`, `career_exams` |
| Scholarships | `pages/Scholarships/ScholarshipsPage` | `GET /scholarships`, save/unsave | `scholarships`, `saved_scholarships`, `v_scholarship_details` |
| Budget planner | `pages/Dashboard/BudgetPlanner` | `POST /budgets/preview`, CRUD `/budgets` | `budget_plans`, `budget_items`, `v_budget_summary`, `fn_remaining_budget` |
| Admin console | `pages/Dashboard/AdminDashboard` | `/admin/*` | all catalogue tables + `audit_logs` + triggers |
| AI Counsellor & Insights | `pages/AiCounsellor`, `components/ai/AiGuidancePanel`, `hooks/useAiAction` | `/ai/*` | `ai_conversations`, `ai_messages`, `ai_generated_roadmaps`, `ai_roadmap_steps` |
| 3D galaxy | `components/home/CareerGalaxy3D` | none (visual only) | none |
| Brand/auth shell | `Navbar`, `MainLayout`, `BrandMark` | `/auth/*` | `users`, `roles` |

---

## 11. Home page sections

- **Hero** with headline, CTA and the **3D career galaxy**. The galaxy is
  auto-animated (no autoplay audio, no blocking UI), bright but low-cost
  (pixel-ratio capped, pauses off-screen, respects `prefers-reduced-motion`).
- **Live stats** come from `GET /careers/stats`, so career/roadmap counts are
  real database counts, not hard-coded marketing numbers.
- **Career categories**, **featured careers**, **match preview** and
  **roadmap showcase** use API data with a clearly labelled offline fallback
  if the backend is down. Fallback content is marked so it cannot be mistaken
  for live data.

Galaxy technical notes for viva:

- Rendered with Three.js into a `<canvas>` inside a `useEffect`.
- Scene: core sphere + wireframe shells + 4 tilted orbit rings + 6 orbiting
  discipline nodes with halo rings + particle field + projected HTML labels.
- Labels are projected from 3D to screen space (`Vector3.project(camera)`),
  pushed radially outward from the orbit centre, then collision-resolved on
  the smaller-overlap axis so pills never cover each other.
- Pointer movement produces a subtle tilt via lerped rotation, not a rerender.
- `ResizeObserver` handles responsiveness; animation pauses when the tab or
  element is hidden; reduced motion disables auto-spin.

---

## 12. Ten-minute demo script

1. **Home (`/`)** — headline, live stats, galaxy. Move the pointer to show the
   subtle tilt and label movement.
2. **Explore careers (`/careers`)** — search "data", filter by stream, change
   sort, move to page 2. Open **Data Scientist**.
3. **Career detail** — match score/band (signed in), skills, exams, courses,
   roadmap preview, backup pathways. Save the career.
4. **Compare (`/careers/compare`)** — pick 2–3 careers, show the comparison
   table (scrolls horizontally on narrow screens).
5. **Sign in** as `demo@avenza.test`. Point out the httpOnly cookie in
   DevTools → Application → Cookies (it is not visible to JS).
6. **Assessment (`/career-discovery`)** — complete the 6 steps, submit, land on
   ranked results. Explain the 25/25/25/15/10 weights.
7. **Dashboard** — overview, saved careers count, roadmap progress (40 % for
   AI Engineer in seed), assessment history with stored answers.
8. **Budget planner** — add tuition + hostel + scholarship, calculate, save,
   reload, delete with the native confirm.
9. **Career switch** — Software Engineer → Data Scientist; show transferable
   vs missing skills and the target roadmap.
10. **Admin** — sign in as `admin@avenza.test`, open Admin Console, show stats,
    search careers, open the audit trail (formatted JSON), and optionally create
    then delete a temporary career.

If the evaluator asks for SQL, switch to `database/README.md` and run selected
queries from `08_viva_queries.sql`.

---

## 13. Viva questions and model answers

**Q1. Why React?**
Component reuse, declarative UI, hooks for state/effects, a large ecosystem and
route-level code splitting. The same catalogue card is reused across search,
home and dashboard.

**Q2. Why Redux Toolkit instead of Context?**
Session, saved careers, assessment history and the wizard draft are read by
many distant components and updated asynchronously. RTK gives a single store,
typed action creators, `createAsyncThunk` lifecycle states and selectors
without prop drilling. Context is fine for rarely changing values, but this app
has frequent async updates.

**Q3. What is the difference between `useEffect` and `useMemo`?**
`useEffect` runs side effects after render (fetching, subscriptions, DOM). It
does not compute a value for render. `useMemo` caches a computed value between
renders. Example: the saved-id `Set` is memoised; catalogue fetches run in an
effect.

**Q4. Why `useCallback` in `useSavedCareers`?**
`isSaved` and `toggleSave` are passed to many cards. Stable identities prevent
unnecessary re-renders and keep effect dependencies predictable.

**Q5. How do protected routes work?**
`ProtectedRoute` wraps the dashboard route element. It reads session status; if
unauthenticated it renders `<Navigate to="/login" state={{ from: location }} />`.
The nested `adminOnly` guard mirrors the server role check. Critically, the
**server** enforces auth on every request — the route guard is only UX.

**Q6. How is the JWT stored and why?**
In an httpOnly, SameSite=Lax cookie. JavaScript cannot read it, reducing XSS
token theft. It is never placed in LocalStorage or returned in the JSON body.
A Bearer fallback exists for tooling.

**Q7. What is in LocalStorage?**
Only the guest wizard draft and a sample toggle (`avenza_guest_v1`). No
passwords, profiles or saved careers. Legacy credential keys are deleted on
migration and never trusted.

**Q8. How does the recommendation engine work?**
Five weighted factors: stream 25, interests 25, skills 25, goal & preferences
15, marks 10 → score out of 100. The same profile always yields the same
ranking (title is the tie-break). The server is authoritative; the client
engine remains only as an offline fallback and home preview.

**Q9. Why keep a client-side engine fallback?**
So the marketing "match preview" still works when the API is unavailable, and
so the assessment UX degrades gracefully. It is labelled as offline and never
writes to the database.

**Q10. How is the app code-split?**
Every route component is `React.lazy`-loaded, with `<Suspense>` in `MainLayout`.
Vite also splits Three.js into its own chunk in production.

**Q11. How do you handle loading and errors?**
Each data view has explicit `loading`, `error` and empty states. `ApiError`
carries the server message and field. `Promise.allSettled` lets the dashboard
load partial data.

**Q12. How is accessibility handled?**
A skip link, semantic landmarks, focus management on route change, `role="status"`
for async messages, labelled icon buttons, visible focus styles, and
`MotionConfig reducedMotion="user"` so animations respect the OS setting.

**Q13. How is the design responsive without a framework?**
CSS Grid/Flex, `clamp()` typography, design tokens, container widths and
breakpoints at ~1040/760/520 px. The comparison table is wrapped in an
`overflow-x: auto` container on small screens.

**Q14. What is the API proxy for?**
Vite forwards `/api` to Express. The browser treats requests as same-origin, so
the auth cookie is stored and sent for `localhost:5173`, avoiding CORS/cookie
`SameSite` problems during development.

**Q15. Why native Fetch instead of Axios?**
It is built into the browser, promise-based and sufficient here. One wrapper
adds JSON parsing, credentials, error normalisation and abort support.

**Q16. How do you prevent stale updates in the wizard?**
Wizard updates dispatch reducer actions (`draftFormPatched`,
`draftOptionToggled`) that read the latest store state, instead of closing over
stale component state. Rapid clicks therefore cannot overwrite a newer answer.

**Q17. How does saving a career work?**
`useSavedCareers.toggleSave` checks Redux's saved set, dispatches
`saveCareer`/`removeSavedCareer` thunks, and the server writes/deletes in
`saved_careers` using the composite key `(user_id, career_id)`. Guests are sent
to `/login` with the current location remembered.

**Q18. What happens to an admin editing a career?**
The admin form calls `PUT /admin/careers/:id`. The service validates, the repo
updates the career and its junction rows in a transaction, and a MySQL trigger
writes an `audit_logs` row with `@current_user_id` as the actor. The UI then
refreshes stats/audit.

**Q19. Why does the audit detail render correctly now?**
`audit_logs.details` is a JSON column, so `mysql2` returns an object. React
cannot render a raw object as a child. `formatAuditDetails()` converts it into a
compact "key: value · key: value" string before rendering.

**Q20. What are the biggest limitations?**
- Seed salaries/fees/scholarships are illustrative, not verified facts.
- The auth/AI rate limiters are in-memory (fine for one server, not a cluster).
- No refresh-token rotation; the JWT simply expires after 7 days.
- No automated React component tests; verification relies on ESLint, Vite build,
  124 API integration checks, 11 AI unit tests, and baseline manual browser
  passes (post-polish automated Chrome DevTools inspection was blocked on
  `DevToolsActivePort ENOENT`).
- `GEMINI_API_KEY` starts empty in `server/.env.example`; once configured in
  `server/.env`, live Gemini responses activate while AVENZA retains grounded
  database fallbacks when unconfigured or unavailable.

---

## 14. Gemini AI Integration Architecture (Final Phase)

1. **No Frontend Key Exposure:** `GEMINI_API_KEY` and `GEMINI_MODEL` live strictly in `server/.env` (`server/src/config/env.js`). React calls `/api/ai/*` through the Vite dev proxy using `aiApi` in `avenza/src/services/api.js`.
2. **Redux vs Local State:** `appSlice.js` holds only shared `aiStatus` (`loadAiStatus` thunk + `selectAiStatus`). Prompt drafts, loading flags, retries, and collapsible explanations stay in `AiCounsellor.jsx` and `useAiAction.js`.
3. **Custom Hook (`useAiAction.js`):** Standardizes Fetch `AbortController` cleanup, `useRef` race-condition cancellation, loading spinners, `ApiError` error state, and `retry()`.
4. **Counsellor UI (`pages/AiCounsellor/AiCounsellor.jsx`):** Uses `useState`, `useEffect`, `useRef` (auto-scroll + composer focus), `useMemo` (profile summary chips), `useCallback`, suggested prompts, controlled `<textarea>`, and safe JSX list/paragraph rendering.
5. **Explainable Hybrid Flow:** Deterministic 100-point compatibility scores (`CareerResultsPage`, `CareerCard`, `CareerDetails`) and SQL skill mappings (`CareerSwitch`) are never overwritten by Gemini; AI adds structured explanations validated server-side with Zod before reaching React.

---

## 15. Honest testing summary

See `FINAL_TESTING_REPORT.md`, `FINAL_TESTING_GUIDE.md`, and `FINAL_DEMO_GUIDE.md` for exact commands and results. In short:

- ESLint passes with **0 errors and 0 warnings**.
- `npm run build` produces a production bundle (`vite build`, 2361 modules, 300ms).
- `cd server && npm run test:ai` passes **11/11** AI validation/fallback/error unit tests.
- `cd server && npm run test:api` passes **124/124** HTTP + MySQL + Multi-Persona + CORS + Live Gemini API checks.
- Note: Automated Chrome DevTools browser verification was **not** claimed because Google Chrome was unavailable (`DevToolsActivePort ENOENT`).
