# MockAI — Error Log & Fix Tracker

This file tracks every issue found while auditing the project, with the error,
the file(s) involved, the fix, and its current status.

Status legend: `TODO` · `IN PROGRESS` · `DONE`

---

## 1. Issues found (captured errors)

| # | Severity | Area | File | Error / Symptom | Status |
|---|----------|------|------|-----------------|--------|
| 1 | 🔴 Critical | Frontend | `client/src/pages/Upload.jsx` | `ReferenceError: Clock is not defined` — the Timer card uses `<Clock />` but `Clock` was never imported. The whole `/upload` page crashes on render. | DONE |
| 2 | 🔴 Critical | Frontend | `client/src/pages/Test.jsx` | Timer auto-submit uses a stale closure. When time runs out the app submits the answers captured when the timer started (usually an empty object), losing the candidate's answers. | DONE |
| 3 | 🔴 Critical | Frontend | `client/src/pages/Test.jsx` | No guard against double submission (timer + manual Finish), so duplicate submit calls are possible. | DONE |
| 4 | 🟠 High | Frontend | `client/src/pages/Test.jsx` | Submit failure was swallowed. If `POST /submit` failed the button silently re-enabled and the user got no error message. | DONE |
| 5 | 🟠 High | Frontend | `client/src/pages/Test.jsx` | If a session was already evaluated, reopening `/test/:id` kept showing the test instead of forwarding to the report. | DONE |
| 6 | 🟠 High | Frontend | `client/src/pages/Results.jsx` | Results page polls forever when evaluation never finishes (server error / AI failure), leaving a permanent loading screen. | DONE |
| 7 | 🟠 High | Frontend | `client/src/pages/Results.jsx` | Results page uses `.card` (which has dark-mode styles) together with hard-coded dark text, so it becomes unreadable after toggling dark mode on another page. | DONE |
| 8 | 🟠 High | Backend | `server/controllers/testController.js` | AI output was trusted as-is. Unknown question `type`/`difficulty` values made Mongoose validation fail or crashed scoring (`difficultyScores[diff].total++`). | DONE |
| 9 | 🟠 High | Backend | `server/controllers/testController.js` | MCQ grading only matched the letter (`B`) against `correctAnswer`. If Gemini returned the full option text, a correct answer was marked wrong. | DONE |
| 10 | 🟠 High | Backend | `server/controllers/testController.js` | Any exception during async evaluation left the session stuck on `submitted` forever, so the UI never resolved. | DONE |
| 11 | 🟡 Medium | Frontend | `client/src/pages/Upload.jsx` | `parsed.skills` was assumed to be an array. A malformed AI response crashed the skills list. | DONE |
| 12 | 🟡 Medium | Frontend | `client/src/pages/Upload.jsx` | Question type, difficulty distribution, interview style and per-question time had state + constants but no UI, so the advertised configuration options could never be changed. | DONE |
| 13 | 🟡 Medium | Frontend | `client/src/App.jsx` | No catch-all route: an unknown URL rendered a blank page. | DONE |
| 14 | 🟡 Medium | Frontend | `client/src/context/ThemeContext.jsx` / `index.html` | Theme was applied only after React mounted (flash of wrong theme), and reading `localStorage` was unguarded. | DONE |
| 15 | 🟡 Medium | Backend | `server/routes/resume.js` | Multer/file-filter errors (wrong type, >5 MB) surfaced as `500` instead of `400`, so the client showed a generic failure. | DONE |
| 16 | 🟡 Medium | Backend | `server/controllers/resumeController.js` | AI resume JSON was spread into the response unvalidated; `skills` could be a string, which broke the client. | DONE |
| 17 | 🟡 Medium | Backend | `server/controllers/testController.js` | JSON parsing was brittle (leading prose or alternate fences broke `JSON.parse`). | DONE |
| 18 | 🟡 Medium | Backend | `server/controllers/testController.js` | 20 short answers were graded sequentially, making evaluation unnecessarily slow. | DONE |
| 19 | 🟡 Medium | Backend | `server/controllers/testController.js` | Gemini calls had no timeout, so a stalled request could hang the whole request/evaluation. | DONE |
| 20 | 🟡 Medium | Backend | `server/.gitignore` | `.env.example` was ignored, so the environment template was never committed. | DONE |
| 21 | 🟡 Medium | Backend | `server/.env.example` | Placeholder values were invalid (`VESION`, `mONGO_URL`, `PORT_NUMBER`). | DONE |
| 22 | 🟢 Low | Frontend | `client/src/pages/Landing.jsx` | Duplicate `Redis` entry in the tech marquee. | DONE |
| 23 | 🟢 Low | Frontend | `client/src/pages/Upload.jsx` | Duplicate `TypeScript` entry in the stack picker categories. | DONE |
| 24 | 🟢 Low | Frontend | `client/src/services/api.js` | No request timeout, so a dead backend left buttons spinning forever. | DONE |
| 25 | 🟢 Low | Backend | `server/server.js` | Unknown `/api/*` paths returned HTML; no root route; narrow CORS origin list. | DONE |
| 26 | 🟢 Low | Frontend | `client/src/components/ErrorBoundary.jsx` | No error boundary: any render error blanked the whole app with no diagnostic. | DONE |

---

## 2. Fix checklist

### Frontend
- [x] Import `Clock` in `Upload.jsx` (crash fix)
- [x] Add question-type, difficulty, interview-style and per-question-time controls
- [x] Validate/normalise parsed resume data before rendering
- [x] Fix timer stale-closure auto-submit with a submit ref
- [x] Prevent double submission and surface submit errors
- [x] Redirect already-evaluated sessions to results
- [x] Bound results polling with a timeout + failure state
- [x] Add dark-mode support to the Results page
- [x] Add a catch-all route
- [x] Add an Error Boundary that captures render errors
- [x] Apply saved theme before first paint
- [x] Add an axios request timeout
- [x] Remove duplicate tech entries

### Backend
- [x] Normalise every AI question before saving/grading
- [x] Robust MCQ / true-false / fill-blank grading
- [x] Mark sessions `failed` when evaluation throws
- [x] Grade short answers with bounded concurrency
- [x] Add timeouts around Gemini calls
- [x] Robust JSON extraction from AI responses
- [x] Validate resume-analysis response
- [x] Return `400` for upload validation errors
- [x] Add root route, JSON 404s, wider CORS
- [x] Fix `.env.example` and `.gitignore`

### Verification
- [x] `npm run build` (client) passes
- [x] `node --check` (server) passes for all files
- [x] MongoDB started locally
- [x] `GET /api/health` returns ok
- [x] Full flow: generate → submit → poll status → results

---

## 3. Verification evidence (run on 2026-12-05)

**Client production build**

```text
✓ 2726 modules transformed.
✓ built in 1.55s
```

**Server syntax**

```text
syntax ok   (node --check for server.js, controllers/, routes/, models/)
```

**API health**

```json
{"status":"ok","database":"connected"}
```

**Full interview flow — objective questions**
- Generated 2 questions (`React`, `Node.js`), submitted correct answers.
- Poll: `submitted` → `evaluated`.
- Result: `2/2`, `100%`, category/difficulty/type breakdown populated,
  improvement plan and 5 badges generated.

**Full interview flow — fill-in-the-blank + short answer**
- Short answer was graded by Gemini (`score: 1`, `verdict: "correct"`).
- Result: `2/2`, `100%`.

**Resume upload (real PDF)**
- `POST /api/resume/parse` → `200`, name/experience/education/skills/
  companies/summary all extracted.

**Upload validation**
- Uploading a `.txt` file → `400`:
  `{"success":false,"message":"Only PDF and DOCX files are supported"}`

**Headless browser render (Chrome, Vite dev server)**

| Route | Rendered marker | Runtime errors |
|-------|-----------------|----------------|
| `/` | “Test Your Tech Skills” | none |
| `/upload` | “Ready to Start?”, “Question Types”, “Interview Style” | none |
| `/test/:id` | “Question Map” | none |
| `/results/:id` | “Mock Interview Results”, “Tech Stack Breakdown” | none |
| `/does-not-exist` | redirects to landing page | none |

Only non-blocking React Router v7 future-flag warnings appeared in the
console; these are informational and do not affect the app.

