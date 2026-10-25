# AVENZA — Fast Viva Quick Revision Guide (10-Minute Read)

> **Course:** Frontend Engineering-II (FEE-II) Evaluation-II  
> **Student:** B.E. Computer Science & Engineering  
> **Project:** AVENZA — Intelligent Career Discovery & Recommendation Platform  
> **Read Time:** 8–10 Minutes

---

## ⚡ 1. One-Page Architecture Summary

```
                      [Browser Window]
                             │
                      <BrowserRouter>
                             │
                      <AuthProvider>  ───► Synced to localStorage ('avenza_auth_user')
                             │
                     <CareerProvider> ───► Synced to localStorage ('avenza_saved_careers', 'avenza_profile')
                             │
                      <MainLayout>    ───► Sticky Glassmorphic Navbar (Displays savedCount badge)
                             │
               ┌─────────────┴─────────────┐
               ▼                           ▼
        [Public Routes]             [Protected Routes]
     ├── / (Home + Three.js Galaxy)   └── /dashboard (via <ProtectedRoute>)
     ├── /about, /features, /faq           ├── /dashboard (Overview)
     ├── /career-discovery (Wizard)        ├── /dashboard/profile
     ├── /career/results (Matches)         └── /dashboard/saved-careers
     ├── /career/:careerSlug (Dynamic)
     └── /login (Client-side Auth)
```

---

## 📖 2. 10 Core Definitions (Remember These Word-for-Word)

1. **SPA (Single Page Application):** Ek web app jo initially single HTML file load karti hai aur route changes par bina full page reload ke JavaScript (React Router) se dynamic content render karti hai.
2. **Virtual DOM:** Real DOM ka lightweight in-memory representation. State change hone par React naye aur purane Virtual DOM ko diff karta hai (**Reconciliation**) aur sirf mutated nodes ko real DOM me patch karta hai.
3. **JSX:** JavaScript XML — syntax extension jo JavaScript ke andar HTML-like markup likhne deta hai, compiled to `React.createElement()`.
4. **Props vs State:** Props parent se child ko milne wala **read-only/immutable** data hai. State component ka **internal mutable** data hai jo re-render trigger karta hai.
5. **Hook:** React functional components me state aur lifecycle features use karne ke special functions (e.g., `useState`, `useEffect`).
6. **Controlled Component:** Input element jiski value React state se control hoti hai (`value={state}` + `onChange`).
7. **Lifting State Up:** Jab do child components ko same data chahiye ho, toh state ko unke closest common parent me move karna.
8. **Context API:** React ka built-in global state sharing mechanism jo prop drilling eliminate karta hai.
9. **Dynamic Route (`useParams`):** Aise routes jinme path parameters hote hain (`/career/:careerSlug`), enabling one component to render dynamic data.
10. **WebGL / Three.js:** High-performance hardware-accelerated 3D graphics library jo HTML5 `<canvas>` element me GPU rendering karti hai.

---

## 📝 3. Essential Syntax Cheatsheet

### `useState`
```javascript
const [value, setValue] = useState(initialValue);
setValue(prev => prev + 1); // Functional updater (avoids stale state)
```

### `useEffect`
```javascript
useEffect(() => {
  // Effect logic
  const timer = setTimeout(() => {}, 1000);
  return () => clearTimeout(timer); // Cleanup on unmount/re-run
}, [dependencies]);
```

### `useRef`
```javascript
const canvasRef = useRef(null);
// Does NOT trigger re-render on mutation:
// canvasRef.current = newRenderer;
return <canvas ref={canvasRef} />;
```

### `useMemo` & `useCallback`
```javascript
const cachedVal = useMemo(() => computeExpensive(a), [a]); // Caches return value
const cachedFn = useCallback(() => handleClick(a), [a]);   // Caches function reference
```

### React Router Hooks
```javascript
const navigate = useNavigate(); // navigate('/career/results')
const { careerSlug } = useParams(); // reads :careerSlug
const location = useLocation(); // reads current URL & state
```

### Context API
```javascript
const MyContext = createContext(null);
// Provider: <MyContext.Provider value={{ data, setData }}>{children}</MyContext.Provider>
// Consumer: const { data } = useContext(MyContext);
```

---

## 🔍 4. Code Evidence & File Map

| What Evaluator Asks For | File in AVENZA | Line Number / Key Symbol |
|---|---|---|
| **App Routing & Guards** | `src/App.jsx` | Line 38: `<Routes>`, Protected `<Route path="dashboard">` |
| **3D Three.js Galaxy & Tilt** | `src/components/home/CareerGalaxy3D.jsx` | Line 136: `new THREE.WebGLRenderer()`, `tilt` state wrapper |
| **Multi-step Wizard State** | `src/hooks/useCareerAssessment.js` | Line 36: `useCareerAssessment()`, `canContinue` |
| **Recommendation Engine** | `src/utils/careerMatcher.js` | Line 22: `WEIGHT` (Stream 25, Interest 25, Skill 25, Goal 15, Marks 10) |
| **Global Auth Context** | `src/context/AuthContext.jsx` | Line 12: `AuthProvider`, Line 39: `useAuth()` |
| **Global Career Bookmarks** | `src/context/CareerContext.jsx` | Line 20: `CareerProvider`, Line 41: `toggleSave()` |
| **Dynamic Career Details** | `src/pages/CareerDetails/CareerDetails.jsx` | Line 21: `useParams()`, `getCareerBySlug()` |
| **Protected Route Logic** | `src/components/auth/ProtectedRoute.jsx` | Line 8: `if (!user) return <Navigate to="/login" ... />` |
| **LocalStorage Hook** | `src/hooks/useLocalStorage.js` | Line 9: `useLocalStorage(key, initialValue)` |
| **Controlled Login Form** | `src/pages/Login/Login.jsx` | Line 28: Regex validation, controlled email/password |

---

## 🎯 5. Top 25 Viva Questions & Short Punchy Answers

1. **Q: What is the main objective of AVENZA?**  
   *A:* To help students discover their optimal career paths using a 6-step assessment and a 100-point multi-factor weighted matching algorithm.

2. **Q: Why Vite over Create React App (CRA)?**  
   *A:* Vite uses native ES modules and esbuild, giving instant server startup (200ms) and lightning-fast HMR compared to CRA's slow Webpack bundling.

3. **Q: How does the 3D Galaxy rotate autonomously and also tilt on hover?**  
   *A:* In `CareerGalaxy3D.jsx`, internal Three.js objects animate continuously via `requestAnimationFrame`. Hover movement is handled by an outer CSS wrapper that applies a restrained ±3.6° tilt based on mouse coordinates.

4. **Q: What happens if a career node moves too far in 3D?**  
   *A:* We scaled the outer radius to `5.6`, dynamically adjust camera distance in `ResizeObserver`, and clamp 2D label coordinates with safe padding (`padX = 48px`).

5. **Q: What are the 5 scoring factors in your matching engine?**  
   *A:* Stream (25%), Interests (25%), Skills (25%), Career Goal (15%), and Marks (10%), totaling 100%.

6. **Q: Why use a Custom Hook for the assessment form?**  
   *A:* To separate form logic (step tracking, draft auto-save, validation) from UI presentation, avoiding polluting global Context.

7. **Q: How is draft progress preserved on page refresh?**  
   *A:* `useLocalStorage` automatically syncs the `currentStep` and `formData` to `avenza_assessment_progress` on every change.

8. **Q: How does `useParams()` work?**  
   *A:* It extracts URL dynamic segments. E.g., for route `/career/:careerSlug`, visiting `/career/ai-engineer` yields `{ careerSlug: "ai-engineer" }`.

9. **Q: What is the difference between `useMemo` and `useCallback`?**  
   *A:* `useMemo` caches the **return value** of a function; `useCallback` caches the **function instance** itself.

10. **Q: Why do we need a cleanup function in `useEffect`?**  
    *A:* To prevent memory leaks, cancel active timers, and dispose Three.js geometries/renderers when a component unmounts.

11. **Q: What is a Protected Route?**  
    *A:* A component wrapper that checks authentication before rendering child routes, redirecting unauthenticated users to `/login`.

12. **Q: How does `toggleSave` work in `CareerContext`?**  
    *A:* It checks if the career ID exists in `savedEntries`. If yes, it filters it out; if no, it appends it, then updates `localStorage`.

13. **Q: Why are array indexes discouraged as keys in lists?**  
    *A:* If list items are filtered, added, or reordered, index keys can cause React to reuse wrong component states and corrupt UI animations.

14. **Q: How do you handle 404 errors?**  
    *A:* `<Route path="*" element={<NotFound />} />` catches all undefined routes, rendering a recovery UI.

15. **Q: What is the difference between `==` and `===`?**  
    *A:* `==` performs type conversion before comparison; `===` strictly checks both value and data type.

16. **Q: What is prop drilling?**  
    *A:* Passing props through multiple intermediate components that don't need the data, solved by Context API.

17. **Q: Does AVENZA use an external backend?**  
    *A:* No. It is intentionally an offline-resilient client-side SPA with `localStorage` persistence.

18. **Q: How does `canContinue` validate Step 2 (Academics)?**  
    *A:* It ensures stream is selected and marks percentage is a valid number between `0` and `100`.

19. **Q: What is Event Delegation in React?**  
    *A:* React attaches a single event listener at the root container rather than attaching individual listeners to every DOM node (SyntheticEvent system).

20. **Q: How does `useRef` differ from `useState`?**  
    *A:* Mutating `useRef.current` does not trigger a re-render, whereas `setState` schedules a re-render.

21. **Q: What is the purpose of `<Outlet />`?**  
    *A:* It acts as a placeholder inside parent layout components (`MainLayout`, `DashboardLayout`) where child routes are rendered.

22. **Q: What is Framer Motion used for in AVENZA?**  
    *A:* Declarative page entrance animations, staggered trust badges, and category card hover transitions.

23. **Q: What CSS feature creates the translucent frosted-glass effect?**  
    *A:* `backdrop-filter: blur(8px)` with semi-transparent background (`rgba(...)`).

24. **Q: How did you verify code quality?**  
    *A:* Ran `npm run lint` (ESLint 0 errors) and `npm run build` (production build compiled in 390ms with 0 errors).

25. **Q: What is the single source of truth for career profiles?**  
    *A:* `avenza_profile` in `localStorage`, read by Recommendations, Career Details, and Dashboard Profile.

---

## ⏱️ 6. Pre-Viva 5-Minute Checklist
- [ ] Dev server running (`npm run dev`) at `http://localhost:5173` or `http://localhost:5175`.
- [ ] Browser tabs open: Home Page, Career Discovery, Recommendations, AI Systems Engineer Detail page.
- [ ] Pen and paper ready for counter / router / component syntax.
- [ ] Remember: **Speak slowly, clearly, and use the technical terms proudly! You are ready!**
