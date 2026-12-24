# 🔐 Auth, Profile, History & PDF Reports — Setup & Testing

This document covers the account layer on top of the MockAI interview flow.
Every interview flow requires a signed-in account; logging in links saved
history, profile stats, badges and downloadable reports to that user.

---

## 1. What was added

| Area | Behaviour |
|------|-----------|
| Login | Email **or** mobile number + 6-digit OTP. No password. |
| OTP delivery | Nodemailer (SMTP) for email, MSG91 **or** Twilio (REST) for SMS. |
| Dev OTP | In development the code is printed to the **server console**. |
| OTP security | HMAC-SHA256 hash + random salt, 5-minute expiry (with a 60-second grace window), 5 attempts, 30-second resend cooldown, per-IP rate limits. The previous code stays valid until its own expiry after a resend. |
| Session | JWT in an `httpOnly` cookie (`SameSite=Lax`, `Secure` in production). Logout increments `tokenVersion`, revoking all previously issued tokens for the user. |
| Profile | Name, emoji/image avatar, email/mobile, skills, total tests, average/best score, progress chart and sticker badges. |
| History | Every session created while logged in is linked to the user and listed with date, technologies and score. |
| Ownership | Requests without a valid session receive `401`; a logged-in user can only read/submit their own sessions. |
| Report | “Download Report” generates a branded vector PDF with scores, strengths, weak areas, improvement plan and badges. |
| UI | Glass/gradient cards, page transitions, skeletons, empty/error states, dark mode, hover effects, confetti for ≥ 80%, reduced-motion support, original SVG sticker badges. |

---

## 2. Install dependencies

```bash
cd server && npm install
cd ../client && npm install
```

The server now uses `cookie-parser`, `jsonwebtoken` and `nodemailer`. The client
uses `canvas-confetti` (PDF generation uses the existing `jspdf`).

---

## 3. Environment variables

Copy the template and fill in the values:

```bash
cp server/.env.example server/.env
```

Existing keys still apply (`GEMINI_API_KEY`, `GEMINI_MODEL`, `MONGO_URI`, `PORT`).
Add the following:

```env
# Authentication
JWT_SECRET=replace_with_a_long_random_string   # openssl rand -hex 32
JWT_EXPIRES_IN=7d
AUTH_COOKIE_NAME=mockai_token
AUTH_COOKIE_DAYS=7
COOKIE_SECURE=false                            # true behind HTTPS
COOKIE_SAMESITE=lax

# OTP
OTP_TTL_MINUTES=5
OTP_MAX_ATTEMPTS=5
OTP_RESEND_SECONDS=30
OTP_GRACE_SECONDS=60                          # accept slightly late codes
OTP_SECRET=                                    # optional; falls back to JWT_SECRET
AUTH_RATE_LIMIT_REQUESTS=                      # optional; dev default 100 / 10 min
AUTH_RATE_LIMIT_VERIFY=                        # optional; dev default 300 / 10 min

# Development: prints the OTP to the server console
NODE_ENV=development

# Email OTP (Nodemailer / SMTP)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_SECURE=false
SMTP_USER=you@gmail.com
SMTP_PASS=your_app_password
MAIL_FROM=MockAI <no-reply@mockai.local>

# SMS OTP: msg91 | twilio | console
SMS_PROVIDER=console
MSG91_AUTH_KEY=
MSG91_TEMPLATE_ID=
MSG91_SENDER_ID=
TWILIO_ACCOUNT_SID=
TWILIO_AUTH_TOKEN=
TWILIO_FROM=
```

### Development default

- `SMS_PROVIDER=console` (or leaving SMS/SMTP blank) is enough to test locally.
- The OTP is printed in the API terminal, for example:
  `[DEV OTP] EMAIL you@example.com → 482913 (expires in 5 min)`
- The browser never receives the OTP in its API response.

### Email with Gmail

1. Enable 2-Step Verification on the Google account.
2. Create an **App Password** (Google Account → Security → App passwords).
3. Use that 16-character password as `SMTP_PASS` and the full address as `SMTP_USER`.
4. Keep `SMTP_HOST=smtp.gmail.com`, `SMTP_PORT=587`, `SMTP_SECURE=false`.

### SMS with MSG91

1. Create an OTP template in the MSG91 dashboard.
2. Set `SMS_PROVIDER=msg91`, `MSG91_AUTH_KEY` and `MSG91_TEMPLATE_ID`.
3. The server calls `POST https://control.msg91.com/api/v5/otp` with the
   mobile number (country code, no `+`) and the generated OTP.

### SMS with Twilio

1. Buy/verify a sender number.
2. Set `SMS_PROVIDER=twilio`, `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN` and
   `TWILIO_FROM` (E.164 format, e.g. `+14155550123`).
3. The server calls the Twilio Messages REST API directly (no SDK needed).

> In production, SMS/email providers must be configured. The `console` provider
> is rejected when `NODE_ENV=production`.

---

## 4. Run locally

```bash
# Terminal 1 — MongoDB
mongod --dbpath /opt/homebrew/var/mongodb --bind_ip 127.0.0.1 --port 27017

# Terminal 2 — API
cd server
npm run dev

# Terminal 3 — client
cd client
npm run dev
```

Open <http://localhost:5173>. The Vite proxy forwards `/api` to
`http://localhost:5001`, so the auth cookie is same-origin and works without
extra CORS setup.

---

## 5. API endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/request-otp` | — | Send an OTP (`{ identifier, name? }`) |
| POST | `/api/auth/verify-otp` | — | Verify OTP, create user if needed, set cookie |
| GET | `/api/auth/me` | optional | Current user or `null` |
| POST | `/api/auth/logout` | — | Revoke issued tokens and clear the auth cookie |
| PATCH | `/api/auth/profile` | required | Update name, avatar, skills |
| GET | `/api/profile` | required | Profile + stats + progress + badges |
| GET | `/api/history?page=1&limit=10&status=evaluated` | required | Paginated own history |
| POST | `/api/test/generate` | required | Links the new session to the logged-in user |
| GET/POST | `/api/test/:id`, `/api/test/:id/submit`, `/api/test/:id/status` | required | Owned sessions require the owner |
| GET | `/api/results/:id` | required | Owned results require the owner |

All interview, result, resume, AI and profile endpoints require a valid JWT
cookie. After logout, previously issued tokens are rejected by `attachUser`.

---

## 6. Testing checklist

### A. Auth is required

1. Log out (or use a private window).
2. Try to open an interview, upload a resume or call `/api/test/generate`: the
   API returns `401` and the UI redirects to `/login`.
3. After logging in, upload a resume → choose stacks → generate → submit →
   results; confirm results load and “Download Report” works.
4. Log out and replay the old cookie: `attachUser` rejects it because the
   user's `tokenVersion` was incremented on logout.

### B. Email/mobile login (development)

1. Go to `/login`, enter `you@example.com` (or `+15551234567`), optional name.
2. Check the API terminal for `[DEV OTP] … → 123456`.
3. Enter the 6-digit code → you land on `/profile`.
4. Refresh the page — you stay logged in (httpOnly cookie).
5. Click the avatar → **Log out**; `/profile` now redirects to `/login`.

### C. OTP rules

- Try a wrong code: the error shows how many attempts remain.
- Wait for the resend countdown, then resend; both the newest code and the previous one still work until the previous one expires.
- Request several codes quickly: the API returns `429` with `retryAfter`.
- After 5 wrong attempts the code is invalidated and a new code is required.
- The code expires after 5 minutes (`OTP_TTL_MINUTES`) plus a 60-second grace window (`OTP_GRACE_SECONDS`).

### D. Profile & history

1. Finish an interview while logged in.
2. Open `/profile` — total tests, average, best, chart and badges update.
3. Open `/history` — the interview appears with date, stacks and score.
4. Edit the profile (name, avatar emoji/URL, skills) and refresh; changes persist.
5. Log in as a second user and open the first user's result URL. The API returns
   `403` and the UI shows the friendly error state.

### E. PDF report

1. Open an evaluated result.
2. Click **Download Report** — a file named
   `MockAI-Report-<name>-<date>.pdf` downloads.
3. Verify the PDF contains the score, strengths, weak areas, improvement plan
   and badges, and that long plans flow onto extra pages with page numbers.

### F. UI polish

- Score ≥ 80% triggers confetti once per result.
- Enable **Reduce motion** in the OS; confetti and page transitions are skipped.
- Toggle dark/light mode on every new page.
- Check mobile widths (360–430 px): nav, OTP form, profile cards and history cards.
- Empty states: new account with no interviews shows friendly CTAs.
- Loading skeletons appear while profile/history load.

### G. Manual API smoke test (cookie jar)

```bash
# 1. Request a code (watch the server terminal for the OTP)
curl -c cookies.txt -X POST http://localhost:5001/api/auth/request-otp \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"tester@example.com","name":"Tester"}'

# 2. Verify (replace 123456 with the console OTP)
curl -b cookies.txt -c cookies.txt -X POST http://localhost:5001/api/auth/verify-otp \
  -H 'Content-Type: application/json' \
  -d '{"identifier":"tester@example.com","otp":"123456","name":"Tester"}'

# 3. Check the session and data
curl -b cookies.txt http://localhost:5001/api/auth/me
curl -b cookies.txt http://localhost:5001/api/profile
curl -b cookies.txt http://localhost:5001/api/history

# 4. Log out
curl -b cookies.txt -X POST http://localhost:5001/api/auth/logout
```

---

## 7. Security notes

- OTPs are never stored in plain text; only a salted HMAC digest is persisted.
- The OTP document is deleted after successful verification and removed by a
  MongoDB TTL index when it expires.
- Auth uses an `httpOnly` JWT cookie, so JavaScript cannot read the token.
- Auth endpoints are rate-limited per IP; OTPs additionally enforce a resend
  cooldown and a hard attempt limit.
- Logout increments `tokenVersion` on the user, so every previously issued JWT
  for that user is rejected on the next request.
- Session and result routes call `ownsSession()`: a session is only
  readable/submittable by its owning user.
- State-changing requests from browsers are checked against `CLIENT_ORIGIN`
  (plus same-host and dev localhost); cross-site requests return `403`.
- Set `JWT_SECRET` and `OTP_SECRET` to strong random values in production.
- Rate limits and the daily AI quota are shared through MongoDB, so they apply
  across multiple API instances. The limiter falls back to in-memory only when
  MongoDB is disconnected.

---

## 8. Troubleshooting

| Symptom | Fix |
|---------|-----|
| OTP not printed | Ensure `NODE_ENV` is not `production`; restart the server after editing `.env`. |
| “Email delivery is not configured” | Set the `SMTP_*` variables or remove `SMS_PROVIDER`/SMTP config for local console mode. |
| Login succeeds but `/profile` still redirects | Check the browser accepted the cookie; use the Vite dev server so `/api` is same-origin. Behind HTTPS set `COOKIE_SECURE=true`. |
| CORS error | Add the frontend origin to `CLIENT_ORIGIN` (comma-separated) or use localhost. |
| 403 on a result | You are logged in as a different user, or the session belongs to another account. |
| Confetti does not fire | Score is below 80%, or the OS “reduce motion” setting is enabled. |
| PDF is blank/blocked | Allow downloads for the site; jsPDF runs entirely in the browser. |
