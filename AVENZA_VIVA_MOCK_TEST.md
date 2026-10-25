# AVENZA — Evaluation-II Mock Viva Exam Paper

> **Course:** Frontend Engineering-II (FEE-II) Evaluation-II  
> **Target Marks:** 25 Marks (Project Work & Viva)  
> **Format:** 30 Challenging Professor-Style Questions with Self-Test Space and Complete Answer Key

---

## 📋 Instructions for the Student
1. Do not look at the Answer Key at the bottom until you have attempted all questions.
2. Treat this as a real viva simulation. Write your answers in your own words in the spaces provided below.
3. Once completed, compare your answers with the Model Answer Key at the end. Score yourself out of 30 points (1 point per question).

---

# 📝 Section 1: Project Architecture & Core Workflow (Q1 – Q8)

### Question 1
Explain the primary problem AVENZA solves and how the student journey flows from landing on the homepage to viewing recommended career paths.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 2
What is the exact technology stack used in AVENZA? Does the project make use of any external cloud backend or database?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 3
In which file is the root route tree defined? Name three distinct types of routes implemented in that file.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 4
How does the application prevent a user from accessing `/dashboard` if they are not logged in? Where is this logic implemented?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 5
Explain the 5 components of the matching formula in `careerMatcher.js` and how many total points they sum up to.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 6
If a user is on Step 3 of the Career Discovery wizard and refreshes the browser, does their progress disappear? Explain how the code handles this.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 7
Where are bookmarked careers stored, and how does the Navbar know the exact count of saved careers in real time?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 8
What happens if a user navigates directly to `/career/results` without taking the assessment? How does the UI gracefully handle this?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

---

# 📝 Section 2: React Core & Hooks (Q9 – Q16)

### Question 9
What is the fundamental difference between Virtual DOM reconciliation and direct DOM manipulation in vanilla JavaScript?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 10
Why must state never be mutated directly (e.g. `formData.name = "Ojas"`) in React?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 11
What is the functional updater pattern in `useState` (e.g., `setCount(prev => prev + 1)`), and why is it preferred over `setCount(count + 1)`?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 12
Explain the three different variations of the `useEffect` dependency array and when each one executes.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 13
Why does `CareerGalaxy3D.jsx` include a return function inside its `useEffect`? What would happen if this return statement was removed?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 14
Distinguish between `useRef` and `useState`. In which two scenarios did you use `useRef` in AVENZA?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 15
Explain the difference between `useMemo` and `useCallback`. Where did you use each one in the project?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 16
Why is using an array index as a `key` prop considered an anti-pattern for dynamic lists? What should be used instead?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

---

# 📝 Section 3: Routing, State Architecture & Forms (Q17 – Q24)

### Question 17
What is a Single Page Application (SPA), and how does client-side routing differ from traditional server-rendered navigation?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 18
Explain how the dynamic route `/career/:careerSlug` works. How does `CareerDetails.jsx` obtain the parameter, and what happens if an invalid slug is entered?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 19
What is prop drilling? Explain how the Context API resolves prop drilling in AVENZA.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 20
Compare React Context API with Redux Toolkit. Why was Context API the appropriate choice for AVENZA?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 21
What is a Controlled Component? Give a brief code example of an input field using controlled state.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 22
How does `canContinue` in `useCareerAssessment.js` validate Step 2 (Academic Background)?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 23
Explain how `useLocalStorage` works in AVENZA. Why does it use `try...catch` blocks?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 24
What is the purpose of `<Outlet />` in React Router? Name the two layout files where `<Outlet />` is used in AVENZA.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

---

# 📝 Section 4: 3D Graphics, CSS & Troubleshooting (Q25 – Q30)

### Question 25
How is the 3D Career Intelligence Galaxy rendered on the homepage? Which external library is used?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 26
Describe how the subtle hover motion is implemented on the 3D Galaxy without interfering with the internal orbital animations.
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 27
How did you prevent the outermost orbital rings and labels (such as `DATA`) from clipping outside the hero container across different screen sizes?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 28
What is CSS Grid `clamp()` and how does it help achieve responsive typography and spacing without writing dozens of media queries?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 29
What CSS properties were used to create the glassmorphic frosted-glass aesthetic in the navigation bar and cards?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

### Question 30
What commands did you execute to ensure that the project is completely free of syntax errors and production build issues? What was the result?
> **Your Answer:**  
> ________________________________________________________________________________  
> ________________________________________________________________________________  

---

# 🔑 Complete Model Answer Key & Scoring Rubric

### Answer 1
AVENZA eliminates career decision guesswork by replacing unstructured questionnaires with a 6-step assessment wizard. The user enters their profile, academics, interests, strengths, and goals; upon submission, the matching algorithm computes their Top 3 career fits. The user can view detailed roadmaps or bookmark careers to their dashboard.

### Answer 2
Tech stack: React 19, Vite 8, React Router v7, Three.js, Framer Motion, Lucide Icons, and Vanilla CSS3. It does NOT use a cloud backend; it operates entirely client-side with `localStorage` persistence.

### Answer 3
Defined in `src/App.jsx`. Three types of routes: (1) Standard public routes (`/about`), (2) Dynamic routes (`/career/:careerSlug`), and (3) Protected nested routes (`/dashboard` wrapped in `<ProtectedRoute>`).

### Answer 4
`src/components/auth/ProtectedRoute.jsx` checks `useAuth().user`. If null, it redirects using `<Navigate to="/login" state={{ from: location }} replace />`.

### Answer 5
In `src/utils/careerMatcher.js`: Stream (25 pts), Interests (25 pts), Skills (25 pts), Career Goal (15 pts), and Marks (10 pts). Total = 100 points.

### Answer 6
Progress is preserved. `useCareerAssessment.js` uses `useLocalStorage('avenza_assessment_progress')` to save `currentStep` and `formData` on every change. On refresh, the state initializes from storage.

### Answer 7
Stored in `localStorage` under `avenza_saved_careers` managed by `CareerContext.jsx`. The Navbar consumes `savedCount` via `useCareerContext()`.

### Answer 8
`CareerResultsPage.jsx` renders an empty state with two action buttons: "Start Free Discovery" or "Load Sample Demo Profile" (`SAMPLE_DEMO_PROFILE`) for instant evaluation testing.

### Answer 9
Direct DOM manipulation is imperative and modifies the browser DOM node-by-node. React's Virtual DOM diffing is declarative: it batches updates and only mutates the minimal required real DOM nodes.

### Answer 10
Direct mutation does not update React's internal fiber state and fails to trigger a re-render. Always use the setter function provided by `useState`.

### Answer 11
`setCount(prev => prev + 1)` receives the guaranteed latest state from the pending state queue, preventing stale closure values during batched asynchronous updates.

### Answer 12
(1) No array: runs on every render. (2) `[]`: runs once after initial mount. (3) `[a, b]`: runs on mount and whenever `a` or `b` changes.

### Answer 13
The return function is the cleanup mechanism. It disposes Three.js geometries, materials, and cancels `requestAnimationFrame`. Without it, background loops cause WebGL context memory leaks.

### Answer 14
`useState` triggers re-renders; `useRef` mutates `.current` without triggering re-renders. Used in AVENZA for (1) binding the Three.js `<canvas>` element and (2) holding the assessment navigation timer.

### Answer 15
`useMemo` caches a calculation's return value (used for `calculateMatches()` in `CareerResultsPage.jsx`). `useCallback` caches a function definition to prevent child re-renders (used in `useCareerAssessment.js`).

### Answer 16
If a list is filtered, sorted, or reordered, array index keys cause React to match the wrong component state. Always use unique identifiers like `career.id` or `category.slug`.

### Answer 17
In an SPA, the browser loads a single HTML file. Client-side routing intercepts link clicks and swaps component trees dynamically without full page reloads.

### Answer 18
`CareerDetails.jsx` uses `const { careerSlug } = useParams()`. If `getCareerBySlug(careerSlug)` returns null, it renders `<NotFound message="..." />`.

### Answer 19
Prop drilling is passing props through intermediary components that do not need them. Context API creates a global provider where any descendant can directly call `useContext()`.

### Answer 20
Context API is built-in with zero bundle overhead, ideal for low-frequency global state like user sessions. Redux Toolkit adds actions, reducers, and DevTools, which would be overkill for AVENZA's scope.

### Answer 21
An input element whose value is controlled by React state:
```jsx
<input value={name} onChange={(e) => setName(e.target.value)} />
```

### Answer 22
It verifies that `formData.stream` is selected, `formData.marks` is non-empty, and when parsed as a number, it falls between 0 and 100 (`marksNum >= 0 && marksNum <= 100`).

### Answer 23
It synchronizes a React state variable with a `localStorage` key. `try...catch` handles environments where storage access throws errors (e.g., incognito quota limits).

### Answer 24
`<Outlet />` marks where child routes should render inside parent layouts. Used in `src/components/layout/MainLayout.jsx` and `src/pages/Dashboard/DashboardLayout.jsx`.

### Answer 25
Using Three.js (`three`) inside an HTML5 `<canvas>` via `THREE.WebGLRenderer` in `src/components/home/CareerGalaxy3D.jsx`.

### Answer 26
Applied via an outer wrapper `.career-galaxy-hover-wrapper` with CSS 3D transforms (`rotateX`, `rotateY`, `translate3d`). It maps pointer coordinates to a 3.6° max tilt and eases back to zero on mouse leave.

### Answer 27
Scaled maximum orbital radius to `5.6`, dynamically stepped back camera distance in `ResizeObserver` for narrow aspect ratios, and clamped 2D label coordinates with safe padding (`padX = 48px`).

### Answer 28
`clamp(min, preferred, max)` sets a responsive fluid value that scales with viewport width while respecting strict minimum and maximum boundaries.

### Answer 29
`backdrop-filter: blur(8px)` or `blur(12px)` combined with semi-transparent background color (`rgba(10, 16, 32, 0.78)`) and thin border (`border: 1px solid rgba(255, 255, 255, 0.12)`).

### Answer 30
Executed `npm run lint` (ESLint 0 errors) and `npm run build` (Vite production build compiled in 390ms with 0 errors).

---

## 📊 Score Interpretation
- **27 – 30 Marks:** Outstanding! You have complete mastery of the codebase and will easily achieve maximum marks in Evaluation-II.
- **22 – 26 Marks:** Strong understanding. Review the few questions you missed in `AVENZA_VIVA_PREPARATION.md`.
- **Below 22 Marks:** Spend 30 minutes revising `AVENZA_VIVA_QUICK_REVISION.md` and test yourself again!
