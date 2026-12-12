# Avenza — Career Discovery & Recommendation Platform

Avenza is a React single-page application that helps students discover, compare, and save career paths. Users complete a guided multi-step **Career Discovery** assessment, get their **top career matches**, browse a dynamic career detail page, and save careers to a personal dashboard.

**Stack:** React 19 + Vite · React Router 7 · Redux Toolkit · Three.js (WebGL) · Framer Motion · lucide-react icons · No backend (data + auth live in the browser/localStorage).

**How data is stored (frontend-only, one versioned key):**

| Key | What it holds |
|-----|---------------|
| `avenza_v2` | `{ accounts, userId, workspaces }` — demo accounts (name, `emailKey`, PBKDF2 `credential`), the active session id, and a separate workspace per account/guest containing the completed profile, saved bookmarks, and auto-saved assessment draft |

Older demo keys are migrated into `avenza_v2` once on load. Passwords are never stored in plaintext: each account stores a random salt plus a PBKDF2-SHA-256 verifier.

## Running the project

```bash
cd avenza
npm install
npm run dev        # start the dev server (http://localhost:5173)
npm run build      # production build
npm run lint       # eslint
```

## Project structure

```
src/
├── components/
│   ├── layout/       Navbar, MainLayout (OuterLayout with <Outlet/>)
│   ├── auth/         ProtectedRoute
│   ├── home/         Home page sections (Hero, Features, WhyAvenza, Footer...)
│   ├── career/       Assessment step components + CareerCard / CareerResults / ProfileSummary
│   └── ui/           Reusable UI components (Button, OptionCard, MatchScore, SkillTag)
├── pages/
│   ├── Home/         Landing page
│   ├── Static/       About, Features, Contact, FAQ
│   ├── CareerDiscovery/  Multi-step assessment wizard
│   ├── CareerResults/    Dedicated results page (/career-recommendations)
│   ├── CareerDetails/    Dynamic career page (/career/:careerSlug)
│   ├── Login/        Demo login form
│   ├── Dashboard/    Dashboard layout + Overview / Profile / Saved Careers
│   └── NotFound/     404 page
├── hooks/            useCareerAssessment, useAuth, useSavedCareers, useDocumentTitle
├── store/            Redux Toolkit state and selectors
├── services/         Browser persistence, auth/PBKDF2, assessment/profile/bookmark normalization, recommendation wrapper, catalog and quote API
├── data/             careers.json, assessmentQuestions.js (single source of truth)
├── utils/            careerMatcher.js (deterministic 100-point match engine)
└── App.jsx           Route tree
```

## How the app works

1. **Career Discovery** (`/career-discovery`) — a 6 step wizard. The `useCareerAssessment` hook reads and updates the current draft in Redux; each step component receives values + handlers via props. Go **Back / Continue**, select single + multi options, everything persists to localStorage on refresh. The final summary step shows only **Back** + **Find My Career Matches** (no Continue).
2. **Recommendations** — submit the assessment to save the completed profile and see the top six careers. Scores use stream, interests, strengths, goal & preferences, and marks (see the scoring table below).
3. **Career detail** (`/career/:careerSlug`) — dynamic route. Shows salary/growth/difficulty, required skills, roadmap, a personalized "why it matches you" note when a completed assessment exists, and falls back to the 404 page for an unknown slug.
4. **Login + Dashboard** — a browser-only demo. The dashboard redirects signed-out visitors to login and returns them to the requested page afterward. Each demo account has its own assessments, profile and saved careers. Guest assessment progress and bookmarks are merged into the account on registration or sign-in.

## Recommendation engine (100 points)

| Factor | Weight | How it is calculated |
|--------|--------|----------------------|
| Academic stream | 25 | The career's recommended streams include the student's stream |
| Interests | 25 | Share of the career's interest set matched, with alias rules (Coding ↔ Programming, Research ↔ Biology, etc.) |
| Strengths / skills | 25 | Share of the career's required skills matched, with related-skill aliases |
| Goal & preferences | 15 | Career-goal sector (9), selected priorities (3), work-style preferences (2), entrance-exam relevance (1) |
| Marks / academics | 10 | Meeting the career benchmark; Class 10/11 profiles receive a small early-stage allowance |

Every factor is returned as integer points in `matchDetails`, so the five values always add up to `matchScore`. Rankings are deterministic (score → goal factor → title) and every card explains which of the student's real selections contributed. Identical profiles always produce identical recommendations.

## Service layer and backend readiness

UI components no longer contain persistence or scoring rules. The service modules are deliberately thin so they can later be replaced by REST calls without changing the UI:

- `accountService.js` — email key hashing + PBKDF2 credential creation/verification
- `browserStorage.js` — versioned load/sanitize/save of the browser workspace
- `assessmentService.js` — assessment defaults, step validation, profile payload building
- `profileService.js` — editable-profile validation and normalization
- `savedCareerService.js` — normalized bookmark entries + guest/account merge
- `recommendationService.js` — recommendation wrapper around the scoring engine
- `careerService.js` — catalog access (`listCareers`, `getCareerBySlug`)
- `insightService.js` — resilient public quote API fetch with timeout/abort

A future MySQL/REST backend can mirror the same input payloads (`buildAssessmentProfile`, `normalizeProfileInput`, stored bookmark ids) while these local implementations remain as offline fallbacks.

---

## React syllabus concept map

Every concept is used **in the real app flow** — nothing is decorative. Each row shows where to look.

| # | Concept | Where Avenza uses it | File(s) |
|---|---------|----------------------|---------|
| 1 | **React components** | The whole UI is split into small components: every `.jsx` under `components/` and `pages/` (Navbar, CareerGalaxy3D, CareerCard, FormStep, DashboardLayout…). | `src/components/**`, `src/pages/**` |
| 2 | **JSX** | HTML-like markup returned from components — `return ( <button>…</button> )` throughout the app. | any `.jsx`, e.g. `components/ui/Button.jsx` |
| 3 | **Props** | `OptionCard` receives `label/description/icon/selected/onSelect/variant`; `CareerCard` receives `career/rank/isSaved/onToggleSave`; every assessment step receives `formData` + handlers. | `components/ui/OptionCard.jsx`, `components/career/CareerCard.jsx` |
| 4 | **State** | Component state lives in `useState` across the app — navbar menu open/closed, expanded cards and login form fields. | `components/layout/Navbar.jsx`, `components/career/CareerCard.jsx`, `hooks/useCareerAssessment.js` |
| 5 | **useState** | `isMobileMenuOpen`, `isExpanded`, `name`/`email`/`password` login fields. | `Navbar.jsx`, `CareerCard.jsx`, `pages/CareerDiscovery/CareerDiscovery.jsx`, `pages/Login/Login.jsx` |
| 6 | **useEffect** | Manage effects and cleanup such as document titles, assessment step focus, and quote requests. | `useDocumentTitle.js`, `CareerDiscovery.jsx`, `CareerInsight.jsx` |
| 7 | **useRef** | `nameInputRef` auto-focuses the name input when Career Discovery starts; `stepTopRef` scrolls the container into view on each step change. | `AboutYouStep.jsx`, `CareerDiscovery.jsx` |
| 8 | **useMemo** | The match calculation only re-runs when the *submitted* profile changes, never on every render (results page + career detail lookup); saved-career scores are memoized and recalculated from the current profile. | `pages/CareerResults/CareerResultsPage.jsx`, `pages/CareerDetails/CareerDetails.jsx`, `hooks/useSavedCareers.js` |
| 9 | **useCallback** | Keep reusable event handlers stable, for example toggling a bookmark. | `useSavedCareers.js` |
| 10 | **Rendering lists** | `.map()` with stable `key`s: education levels, stream/interest/strength/priority option grids, career results, required skills, match reasons, roadmap stages, dashboard sidebar items, saved-career cards. | `AboutYouStep.jsx`, `CareerCard.jsx`, `CareerResults.jsx`, `CareerDetails.jsx`, `DashboardLayout.jsx`, `ProfilePage.jsx` |
| 11 | **Conditional rendering** | Empty state vs ranked results; expandable "More Details"; saved-careers empty vs list; login error message; profile save confirmation. | `CareerDiscovery.jsx`, `CareerCard.jsx`, `pages/Dashboard/SavedCareers.jsx` |
| 12 | **Event handling** | `onClick` (card select, save toggle, mobile menu, expand), `onChange` (text inputs, slider), `onSubmit` (login + profile forms). | across app, e.g. `AboutYouStep.jsx`, `Login.jsx`, `ProfilePage.jsx` |
| 13 | **Forms** | The multi-step Career Discovery form, the Login form, and the editable Dashboard profile form. | `CareerDiscovery.jsx`, `Login.jsx`, `ProfilePage.jsx` |
| 14 | **Controlled components** | Inputs whose `value` comes from state and change through `onChange`/handlers: name field, marks slider, login fields, profile inputs/selects. | `AboutYouStep.jsx`, `components/career/AcademicBgStep.jsx`, `Login.jsx`, `ProfilePage.jsx` |
| 15 | **Component composition** | `FormStep` renders children (the step content) inside a shared header/footer; `DashboardLayout` and `MainLayout` render their sub-page via `<Outlet/>`; `CareerCard` is built from `MatchScore` + `SkillTag`; `ProtectedRoute` wraps `DashboardLayout`. | `components/career/FormStep.jsx`, `components/layout/MainLayout.jsx`, `pages/Dashboard/DashboardLayout.jsx`, `App.jsx` |
| 16 | **Reusable UI components** | The `components/ui/` library is reused across pages: `Button` (variants), `ProgressBar`, `OptionCard` (6 style variants), `MatchScore`, `SkillTag`. | `src/components/ui/*` |
| 17 | **Lifting state up** | The assessment host provides the active step with its answers and handlers. | `CareerDiscovery.jsx`, `useCareerAssessment.js` |
| 18 | **Prop drilling basics** | `formData` + handlers flow parent → step → option cards (2–3 levels); saved careers state flows `CareerResults` → `CareerCard`. | `CareerDiscovery.jsx` → step components → `OptionCard`; `CareerResults.jsx` → `CareerCard` |
| 19 | **Custom hooks** | Reuse assessment state access, bookmarks, sign-out and document titles. | `src/hooks/` |
| 20 | **React Router** | `<BrowserRouter>`/`<Routes>`/`<Route>` in `App.jsx`; navigation with `<NavLink>`, `<Link>`, `useNavigate`, `useLocation`. | `src/App.jsx`, `Navbar.jsx`, `Home.jsx`, `Login.jsx` |
| 21 | **Nested routes** | `/dashboard` → `DashboardLayout` (with `<Outlet/>`) → `index` (Overview), `profile`, `saved-careers`. The whole site also nests under `MainLayout`. | `src/App.jsx`, `pages/Dashboard/DashboardLayout.jsx` |
| 22 | **Dynamic routes** | `/career/:careerSlug` renders one of 14 careers. | `src/App.jsx`, `pages/CareerDetails/CareerDetails.jsx` |
| 23 | **Route parameters** | `useParams()` reads `careerSlug` from the URL; the matching career is looked up with `getCareerBySlug`. | `pages/CareerDetails/CareerDetails.jsx`, `services/careerService.js` |
| 24 | **Protected routes** | `ProtectedRoute` checks `useAuth()`; if logged out it redirects to `/login` with `state.from` set — after login the user is sent back to the page they asked for. The dashboard section is fully wrapped. | `components/auth/ProtectedRoute.jsx`, `App.jsx`, `pages/Login/Login.jsx` |
| 25 | **404 page** | `path="*"` renders `NotFound` (with Back to Home / Career Discovery buttons). It is also reused when the career slug in the URL matches nothing. | `src/App.jsx`, `pages/NotFound/NotFound.jsx`, `CareerDetails.jsx` |

## Where to look to *explain* each main React feature

- **`useState`, `useEffect`, `useRef`, `useMemo`, `useCallback`** — all five are used in one file: `src/pages/CareerDiscovery/CareerDiscovery.jsx`.
- **Custom hooks** — `src/hooks/useCareerAssessment.js` is the best single example (assessment state, actions and validation).
- **Controlled forms** — `src/pages/Login/Login.jsx` is the smallest, cleanest example.
- **Routes (nested / dynamic / protected / 404)** — `src/App.jsx` is the full route tree.