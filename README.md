# AVENZA — Career Discovery & Pathway Intelligence

AVENZA is a full-stack career discovery and educational pathway planning platform built with **React 19 + Vite**, **Redux Toolkit**, **Express.js**, **MySQL 8 (`mysql2`)**, and **Google Gemini AI**. It combines a deterministic 100-point career matching engine with relational MySQL persistence, structured learning roadmaps, institutional & scholarship directories, financial planning, an admin console, and grounded AI career guidance.

> **Illustrative Data Notice:** Sample salary ranges, college fees, eligibility notes, and demonstration scholarships are illustrative academic data labeled transparently in the UI. Always verify live admissions, exam dates, fees, and financial aid on official portals.

---

## Core Features

- **Interactive Career Discovery (6 Steps):** Captures education stage, academic stream (`PCM`, `PCB`, `Commerce`, `Arts`, `Other`), marks, interests, core strengths, career goals, and priorities with guest draft persistence.
- **Transparent 100-Point Recommendation Engine:** Scores every career deterministically across Stream (`25`), Interests (`25`), Skills (`25`), Goal & Preferences (`15`), and Marks (`10`) with factor-level explanations and frozen historical snapshots (`Assessment History`).
- **60-Career Explorer & Interactive 3D Galaxy:** Search, filter by category/stream/growth/marks, sort, paginate, inspect detailed roadmaps, and explore pathways around an autonomous Three.js career galaxy.
- **Career Comparison & Career Switching:** Compare up to three careers side by side, analyze transferable vs. missing skills across target paths or custom skill sets, and discover backup options via relational MySQL skill mappings.
- **Learning Roadmaps & Progress Tracking:** Interactive 5-stage study timelines (`300` seeded milestone steps) with MySQL persistence across sessions, plus saved personalized AI study schedules.
- **College Finder, Entrance Exams & Scholarships:** Filter relational catalogues linking Indian entrance exams (`JEE`, `NEET`, `CUET`, `CLAT`, `CAT`, `GATE`, etc.), courses, colleges, and scholarships with user bookmarks.
- **Education Budget Planner:** Multi-year tuition, hostel, travel, books, living expense, and scholarship deductions powered by MySQL aggregation and stored functions.
- **Gemini AI Integration (Server-Side Only):** AI Career Counsellor (`/ai-counsellor`) with MySQL conversation persistence, *Explain My Match*, *AI Career Insights*, *AI Roadmap Generator*, *AI Comparison Summary*, and *AI Switch Guidance*—with grounded database fallbacks whenever `GEMINI_API_KEY` is unset.
- **Role-Protected Admin Console (`/dashboard/admin`):** Server-verified CRUD across careers, categories, skills, courses, roadmaps, colleges, exams, and scholarships, backed by MySQL trigger audit logs and summary statistics.

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, React Router DOM 7, Redux Toolkit 2, React Redux 9, Framer Motion, Three.js, Lucide React, CSS3, Native Fetch API |
| **Backend** | Node.js, Express 5, `mysql2` (native parameterized SQL, no ORM), `bcrypt`, `jsonwebtoken` (HttpOnly cookies), `cookie-parser`, `cors`, `dotenv`, `@google/genai`, `zod` |
| **Database** | MySQL 8 (`avenza_db` — normalized relational schema up to 3NF, views, stored functions, IN/OUT/INOUT/cursor procedures, triggers, ACID transactions, indexes) |

---

## System Architecture

```text
React + Vite Frontend (:5173)
   │  Native Fetch API (/api proxy, HttpOnly cookie session)
   ▼
Express REST API (:5000)
   │  CORS & Origin Guard → Auth / Role Middleware → Controllers → Services → Repositories
   ├───────────────────────────────────┐
   ▼                                   ▼
MySQL 8 (avenza_db)            Google Gemini API (@google/genai)
(mysql2 connection pool,       (server-side only via GEMINI_API_KEY,
 views, procs, triggers,        Zod schema validation + offline
 transactions, EXPLAIN)         database fallback)
```

---

## Project Folder Structure

```text
├─ avenza/                       # React + Vite frontend
│  ├─ public/                    # Static assets (favicon.svg)
│  ├─ src/
│  │  ├─ components/             # UI primitives, AI panels, layout, galaxy & home sections
│  │  ├─ data/                   # Assessment options & offline fallback data
│  │  ├─ hooks/                  # Custom hooks (useAuth, useCareerAssessment, useSavedCareers, useAiAction)
│  │  ├─ pages/                  # Route pages (Home, Discovery, Results, Explorer, Compare, Details, Dashboard, Admin, AI Counsellor)
│  │  ├─ services/               # Native Fetch API wrapper & helpers
│  │  ├─ store/                  # Redux Toolkit store & appSlice
│  │  └─ styles/                 # Design tokens & shared styles
│  ├─ eslint.config.js
│  ├─ vite.config.js
│  └─ package.json
├─ server/                       # Express REST API & tests
│  ├─ scripts/                   # Automated AI unit tests & full-stack API smoke suite
│  ├─ src/
│  │  ├─ config/                 # Env loader & mysql2 connection pool
│  │  ├─ controllers/            # HTTP request handlers
│  │  ├─ middleware/             # Auth, role checks, origin guard, rate limiters, error handling
│  │  ├─ repositories/           # Parameterized SQL queries & transaction helpers
│  │  ├─ routes/                 # Modular REST routers
│  │  ├─ services/               # Scoring, domain logic, Gemini client & AI counsellor service
│  │  └─ utils/                  # Zod validators & HTTP errors
│  ├─ .env.example               # Environment variable template (safe placeholders)
│  └─ package.json
├─ database/                     # Hand-written MySQL 8 scripts & ER documentation
│  ├─ 01_schema.sql              # Core tables, keys, constraints
│  ├─ 02_seed_data.sql           # 60 careers, 300 steps, colleges, exams, scholarships
│  ├─ 03_views.sql               # Relational summary views
│  ├─ 04_functions.sql           # Stored functions
│  ├─ 05_procedures.sql          # Stored procedures (IN/OUT/INOUT & cursor report)
│  ├─ 06_triggers.sql            # Audit log & business-rule validation triggers
│  ├─ 07_indexes.sql             # Query optimization indexes
│  ├─ 08_viva_queries.sql        # Comprehensive SQL demonstration queries
│  ├─ 09_transaction_demo.sql    # Transaction & rollback demonstration
│  ├─ 10_ai_migration.sql        # Incremental migration for AI conversations & roadmaps
│  ├─ seed/                      # Seed generator scripts
│  └─ README.md                  # Database ER diagram, normalization & SQL guide
├─ docs/
│  └─ API.md                     # REST API endpoint specification
├─ FEE_VIVA_GUIDE.md             # Frontend Engineering-II viva reference
├─ DBMS_VIVA_GUIDE.md            # Database Management Systems viva reference
├─ FINAL_DEMO_GUIDE.md           # Evaluation demonstration walkthrough
├─ FINAL_TESTING_GUIDE.md        # Step-by-step manual & browser verification guide
├─ FINAL_TESTING_REPORT.md       # Detailed automated/database/browser test report
└─ .gitignore
```

---

## Setup & Installation

### 1. MySQL Database Setup (`avenza_db`)
Requires **MySQL 8.0.16+** (`CHECK` constraints). Run scripts `01` through `10` in strict dependency order:

```powershell
# PowerShell example (run from repository root)
$mysql = "C:\Program Files\MySQL\MySQL Server 8.0\bin\mysql.exe"
$db = "D:\Fee project\database"
foreach ($f in @('01_schema.sql','02_seed_data.sql','03_views.sql','04_functions.sql',
                 '05_procedures.sql','06_triggers.sql','07_indexes.sql',
                 '08_viva_queries.sql','09_transaction_demo.sql','10_ai_migration.sql')) {
  cmd /c "`"$mysql`" -u root -p --default-character-set=utf8mb4 < `"$db\$f`""
}
```

macOS/Linux:
```bash
for f in database/*.sql; do mysql -u root -p --default-character-set=utf8mb4 < "$f"; done
```

> See [`database/README.md`](database/README.md) for ER diagrams, normalization proofs, and local demonstration user setup.

### 2. Backend Setup (`server/`)

```powershell
cd server
npm install
Copy-Item .env.example .env
# Edit server/.env with your local MySQL password, a strong JWT_SECRET, and optional GEMINI_API_KEY
npm run db:check
npm start          # Starts Express API on http://127.0.0.1:5000
```

#### Required & Optional Environment Variables (`server/.env`)

Never commit `.env` files or real credentials. Use [`server/.env.example`](server/.env.example) as your template:

| Variable | Example Placeholder | Purpose |
|---|---|---|
| `NODE_ENV` | `development` | Environment mode (`development` or `production`) |
| `PORT` | `5000` | Express HTTP port |
| `DB_HOST` | `127.0.0.1` | MySQL host |
| `DB_PORT` | `3306` | MySQL port |
| `DB_USER` | `root` | MySQL username |
| `DB_PASSWORD` | `<your_mysql_password>` | MySQL password (keep private) |
| `DB_NAME` | `avenza_db` | Target MySQL schema |
| `JWT_SECRET` | `<long_random_secret>` | Secret for signing HttpOnly JWT session cookies |
| `CLIENT_ORIGIN` | `http://127.0.0.1:5173,http://localhost:5173` | Comma-separated allowed browser origins |
| `GEMINI_API_KEY` | `<optional_google_gemini_key>` | Google Gemini API key (backend only; blank triggers safe fallback mode) |
| `GEMINI_MODEL` | `gemini-3.5-flash-lite` | Configurable Gemini model ID |

### 3. Frontend Setup (`avenza/`)

```powershell
cd avenza
npm install
npm run dev        # Starts Vite dev server on http://localhost:5173
```

The Vite dev server proxies `/api` requests cleanly to `http://127.0.0.1:5000`, keeping HttpOnly session cookies same-origin in local development.

---

## Verification Commands

```powershell
# Frontend lint & production build
cd avenza
npm run lint
npm run build

# Backend MySQL connection, AI unit tests & full API smoke suite (ensure backend is running on :5000)
cd server
npm run db:check
npm run test:ai
npm run test:api
```

---

## Additional Documentation

- **API Reference:** [`docs/API.md`](docs/API.md)
- **Database & SQL Architecture:** [`database/README.md`](database/README.md)
- **FEE-II Viva Guide:** [`FEE_VIVA_GUIDE.md`](FEE_VIVA_GUIDE.md)
- **DBMS Viva Guide:** [`DBMS_VIVA_GUIDE.md`](DBMS_VIVA_GUIDE.md)
- **Evaluation Demo Script:** [`FINAL_DEMO_GUIDE.md`](FINAL_DEMO_GUIDE.md)
- **Manual Testing Checklist & Report:** [`FINAL_TESTING_GUIDE.md`](FINAL_TESTING_GUIDE.md) · [`FINAL_TESTING_REPORT.md`](FINAL_TESTING_REPORT.md)
