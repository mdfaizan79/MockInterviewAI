# MockAI Production Deployment Guide

Target architecture (Option A):

| Layer | Host | Notes |
| --- | --- | --- |
| Frontend (React/Vite SPA) | **Cloudflare Pages** | Static build, CDN, free TLS, SPA `_redirects` |
| API (Express/Node 22) | **Fly.io** (`bom` region) | Always-on Node process for long Gemini calls, evaluation worker, graceful shutdown |
| Database | **MongoDB Atlas** | Separate database per environment (`mockai_prod`, `mockai_staging`), IP allowlist |

Two wiring options are supported by the same code:

1. **Split domain (recommended):** `https://app.example.com` (Pages) → `https://api.example.com` (Fly).
   Use a shared parent domain and optionally `COOKIE_DOMAIN=.example.com` so cookies are first-party for both,
   or set `COOKIE_SAMESITE=none` + `COOKIE_SECURE=true` (Safari may block third-party cookies on unrelated domains).
2. **Same domain:** point `https://app.example.com/api/*` at the Fly app (Cloudflare Worker/Proxy or Nginx).
   Then `VITE_API_BASE_URL` stays empty and cookies are first-party.

---

## 1. MongoDB Atlas

1. Create a project and two clusters (or two databases on one cluster):
   - `mockai-prod` → database `mockai_prod`
   - `mockai-staging` → database `mockai_staging`
   - Start with M0/Flex for launch, move to M10+ when you need continuous backups/SLAs.
2. **Database user:** least privilege (`readWrite` on the specific database only, not `atlasAdmin`).
3. **Network access (IP allowlist):**
   - Add the static egress IP(s) of your Fly app. Attach a Fly dedicated IPv4 (`fly ips allocate-v4`) or use a Fly
     proxy/NAT with a fixed egress IP, then allowlist that IP `/32`. Do **not** open `0.0.0.0/0` in production.
   - For local admin tasks, temporarily add your own IP, then remove it.
4. Connection string:
   `mongodb+srv://<user>:<url-encoded-password>@<cluster>.mongodb.net/mockai_prod?retryWrites=true&w=majority`
   Keep one database name per environment.
5. **Indexes:** production runs with `autoIndex: false`. Build indexes once per release:
   `npm run db:indexes` (run automatically by Fly `release_command` and docker-compose). It creates all unique,
   TTL and query indexes (users, OTP TTL, AI usage, sessions/evaluation sweeper, ATS, follow-ups, deep dives,
   practice, rate limits, dashboard cache).
6. **Backups / restore:**
   - Enable Atlas cloud backups on a paid tier (M10+), or run scheduled `mongodump` from a trusted host.
   - Restore with `mongorestore --uri "$MONGO_URI" --drop /path/to/dump`.
   - Test a restore into a staging database before relying on it.
   - Uploads are never written to disk (memory storage only), so the database is the only stateful store.

---

## 2. Environment variables

Copy `server/.env.example` for local use; set production values as Fly secrets. Never commit real `.env` files.
`client/.env.example` documents the single public build variable (all `VITE_*` values are public in the browser).

### Server (Fly secrets / host env)

| Variable | Required (prod) | Example / default | Purpose |
| --- | --- | --- | --- |
| `NODE_ENV` | yes | `production` | Enables strict validation, generic 500s, secure cookies, `autoIndex:false` |
| `PORT` | no | `5001` | Listen port (binds `0.0.0.0`) |
| `TZ` | recommended | `UTC` | Server clock; streak/daily logic explicitly uses Asia/Kolkata |
| `LOG_LEVEL` | no | `info` | pino log level (JSON to stdout) |
| `CLIENT_ORIGIN` | yes | `https://app.example.com` | Comma-separated CORS allowlist; required in production |
| `MONGO_URI` | yes | `mongodb+srv://…/mockai_prod` | Atlas connection string (unique per env) |
| `JWT_SECRET` | yes | `openssl rand -hex 32` | JWT signing key; ≥32 chars, not a placeholder/default |
| `JWT_EXPIRES_IN` | no | `7d` | Token lifetime |
| `AUTH_COOKIE_NAME` | no | `mockai_token` | httpOnly cookie name |
| `AUTH_COOKIE_DAYS` | no | `7` | Cookie max-age in days |
| `COOKIE_SECURE` | yes | `true` | Must be `true` in production (HTTPS only) |
| `COOKIE_SAMESITE` | no | `lax` | `lax` (same site/subdomains) or `none` (cross-site; needs Secure) |
| `COOKIE_DOMAIN` | split domain only | `.example.com` | Shared cookie domain for `app.` + `api.` |
| `OTP_SECRET` | recommended | `openssl rand -hex 32` | HMAC secret for OTP hashes (falls back to JWT_SECRET) |
| `OTP_TTL_MINUTES` / `OTP_GRACE_SECONDS` / `OTP_MAX_ATTEMPTS` / `OTP_RESEND_SECONDS` | no | `5` / `60` / `5` / `30` | OTP policy |
| `AUTH_RATE_LIMIT_REQUESTS` / `AUTH_RATE_LIMIT_VERIFY` | no | `10` / `30` (prod) | Per-IP OTP request/verify limits per 10 min |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASS` | unless SMS provider | `smtp.postmarkapp.com`, `587`, `false` | Email OTP delivery |
| `MAIL_FROM` | with SMTP | `MockAI <no-reply@auth.example.com>` | Verified sender; `.local`/localhost rejected in prod |
| `SMS_PROVIDER` | no | `console` / `msg91` / `twilio` | `console` is rejected in prod unless SMTP is configured |
| `MSG91_AUTH_KEY`, `MSG91_TEMPLATE_ID`, `MSG91_SENDER_ID` | msg91 | — | MSG91 SMS OTP |
| `TWILIO_ACCOUNT_SID`, `TWILIO_AUTH_TOKEN`, `TWILIO_FROM` | twilio | — | Twilio SMS OTP |
| `GEMINI_API_KEY` | yes | — | Google AI key (billing enabled) |
| `GEMINI_MODEL` | no | `gemini-3.6-flash` | Model name |
| `GEMINI_TIMEOUT_MS` | no | `110000` | Per-request AI timeout cap (below request timeout) |
| `AI_DAILY_LIMIT` | no | `50` | Shared daily AI credits per user (Asia/Kolkata day). Single-call routes cost 1; test/JD generation costs up to 5 |
| `AI_RATE_LIMIT_MAX` / `AI_RATE_WINDOW_MS` | no | `30` / `300000` | Shared per-user AI request burst limit across all AI routes |
| `FOLLOWUP_RATE_LIMIT_IP` / `FOLLOWUP_RATE_LIMIT_USER` / `VOICE_TRANSCRIBE_RATE_LIMIT` | no | `30` / `60` / `30` | Additional AI route limits (MongoDB shared) |
| `FOLLOWUP_DECISION_TIMEOUT_MS` | no | `20000` | Follow-up decision timeout |
| `REQUEST_TIMEOUT_MS` | no | `120000` | Node HTTP request timeout |
| `EVAL_POLL_INTERVAL_MS` | no | `10000` | Durable evaluation sweeper interval |
| `EVAL_STALE_AFTER_MS` | no | `120000` | Heartbeat staleness before another instance reclaims a job |
| `EVAL_MAX_ATTEMPTS` | no | `3` | Max crash retries per evaluation |
| `SENTRY_DSN` | no | empty | Optional Sentry error monitoring (PII scrubbed) |
| `SANDBOX_URL`, `SANDBOX_API_KEY` | no | empty | Live-coding sandbox (separate service; feature is coming soon) |

### Client (Cloudflare Pages build env)

| Variable | Required | Example | Purpose |
| --- | --- | --- | --- |
| `VITE_API_BASE_URL` | no | `` (same-origin) or `https://api.example.com` | API base; `/api` is appended automatically. **Public value** — never put secrets in `VITE_*` |

---

## 3. Email deliverability (SPF / DKIM / DMARC)

Use a transactional provider or your own SMTP with a dedicated subdomain such as `auth.example.com`:

1. **SPF** (`TXT` on `auth.example.com`): `v=spf1 include:<provider-spf> ~all`
2. **DKIM**: add the provider's CNAME/TXT records and enable signing for the sending domain.
3. **DMARC** (`_dmarc.auth.example.com` TXT): start with `v=DMARC1; p=none; rua=mailto:dmarc@example.com`,
   monitor reports, then move to `p=quarantine` / `p=reject`.
4. Set `MAIL_FROM` to the verified domain; verify with the admin test script after deploy:
   `fly ssh console -a mockai-api -C "npm run send-test-otp -- --email you@example.com"`

The script only runs with `NODE_ENV=production`, sends through the configured real provider, and never prints the OTP.
SMS providers (MSG91/Twilio) are only used in production; OTPs are never logged there.

---

## 4. Deploy the API to Fly.io

```bash
cd server
fly launch --no-deploy --copy-config --name mockai-api   # review fly.toml (region bom, 1 GB, health /api/ready)
fly volumes create ...                                   # not required: no disk uploads
fly secrets set \
  NODE_ENV=production TZ=UTC \
  MONGO_URI='mongodb+srv://…/mockai_prod' \
  CLIENT_ORIGIN='https://app.example.com' \
  JWT_SECRET="$(openssl rand -hex 32)" \
  OTP_SECRET="$(openssl rand -hex 32)" \
  COOKIE_SECURE=true COOKIE_SAMESITE=lax \
  GEMINI_API_KEY='…' \
  SMTP_HOST='…' SMTP_PORT=587 SMTP_SECURE=false SMTP_USER='…' SMTP_PASS='…' MAIL_FROM='MockAI <no-reply@auth.example.com>'
fly deploy
fly logs
```

- `fly.toml` runs `npm run db:indexes` as a `release_command` before traffic shifts.
- Health checks hit `/api/ready` (MongoDB ping, no writes). `/api/health` is a fast liveness probe.
- Set `COOKIE_SAMESITE=none` (and `COOKIE_DOMAIN=.example.com` if applicable) for unrelated split origins.
- Scale: `fly scale count 2` works because rate limits, OTP cooldown, AI daily quota, dashboard cache and
  evaluation jobs are stored in MongoDB (no in-memory state required).
- Recommended VM: `shared-cpu-1x` 1 GB (`fly.toml`); 256 MB is too tight for PDF parsing + long AI calls.

---

## 5. Deploy the frontend to Cloudflare Pages

1. Push the repo to GitHub/GitLab.
2. Cloudflare Dashboard → **Workers & Pages → Create → Pages → Connect to Git**.
3. Build settings:
   - Root directory: `client`
   - Build command: `npm ci && npm run build`
   - Output directory: `dist`
   - Environment variable: `VITE_API_BASE_URL` = `https://api.example.com` (or leave empty for same-origin `/api`).
4. `client/public/_redirects` (`/* /index.html 200`) handles SPA deep links and refreshes on every route.
5. `client/public/_headers` sets long-lived immutable caching for `/assets/*`, no-cache for `index.html`, and
   security headers (CSP, HSTS, nosniff, frame deny, permissions policy).
6. Custom domain: Pages → Custom domains → add `app.example.com`; Cloudflare provisions TLS automatically.
7. Point DNS for `api.example.com` at Fly (`fly certs add api.example.com` + the DNS records Fly prints).
8. Keep `VITE_API_BASE_URL` and `CLIENT_ORIGIN` consistent (no trailing slash needed; origins only in `CLIENT_ORIGIN`).

---

## 6. Post-deploy smoke test

```bash
# Liveness + readiness
curl -fsS https://api.example.com/api/health
curl -fsS https://api.example.com/api/ready

# Security headers + no x-powered-by
curl -sI https://api.example.com/api/health | grep -iE 'content-security-policy|x-powered-by|x-content-type|x-request-id'

# CORS: allowed origin gets ACAO, unknown origin does not
curl -sI -H 'Origin: https://app.example.com' https://api.example.com/api/health | grep -i access-control
curl -sI -H 'Origin: https://evil.example' https://api.example.com/api/health | grep -i access-control || echo 'rejected'

# SPA deep link + cache headers
curl -sI https://app.example.com/results/abc | grep -iE 'HTTP/|cache-control|content-security-policy'
```

Manual flow:

1. Open `https://app.example.com`, request an email OTP, confirm it arrives and is not in logs.
2. Verify the login cookie is `HttpOnly; Secure; SameSite=Lax` (or `None` for split sites) and scoped correctly.
3. Upload a PDF/DOCX resume, run an ATS check, start a technical test, submit it, refresh the results page.
4. Confirm `/api/test/:id/status` transitions `submitted → evaluated`; kill/restart the API mid-evaluation and
   verify the sweeper resumes it after `EVAL_STALE_AFTER_MS`.
5. Confirm rate limiting/OTP cooldown with rapid requests.

---

## 7. Rollback and secret rotation

**Rollback (Fly):** `fly releases` → `fly releases rollback <version>`; or `fly deploy --image <previous-image>`.
**Rollback (Pages):** Cloudflare Pages → Deployments → select previous production deployment → Rollback.
If a release added an index that must be removed, drop it manually in Atlas after rolling back code.

**Secret rotation:**

1. MongoDB: create a new database user/password, update `MONGO_URI` secret (`fly secrets set MONGO_URI=…`),
   wait for rolling restart, then delete the old user.
2. JWT/OTP: generate a new secret (`openssl rand -hex 32`), `fly secrets set JWT_SECRET=…` (this invalidates
   existing sessions and OTP hashes; users simply sign in again).
3. Gemini/SMTP/SMS keys: rotate at the provider, then `fly secrets set` the new value. Fly restarts machines automatically.
4. Never reuse dev values in production; validation fails fast on weak/default secrets.

---

## 8. Troubleshooting

| Symptom | Likely cause | Fix |
| --- | --- | --- |
| API exits on boot with "Invalid server environment configuration" | Missing/weak prod env (JWT_SECRET, COOKIE_SECURE, CLIENT_ORIGIN, SMTP/SMS, GEMINI_API_KEY) | Read the listed variable names (values are never logged) and `fly secrets set` them |
| `/api/ready` returns 503 | Mongo unreachable or Atlas IP allowlist missing | Check `MONGO_URI`, allowlist Fly egress IP, Atlas cluster status |
| Browser CORS error | `CLIENT_ORIGIN` missing the exact frontend origin (scheme + host, no path) | Add origin to `CLIENT_ORIGIN`, restart/redeploy |
| Login succeeds but user is logged out on refresh | Cookie blocked/not sent: cross-site API with `SameSite=Lax`, or `COOKIE_DOMAIN` wrong | Use shared parent domain + `COOKIE_DOMAIN`, or `COOKIE_SAMESITE=none` + `COOKIE_SECURE=true`; verify HTTPS |
| 413/400 on upload | File > 5 MB, wrong magic bytes, or Nginx `client_max_body_size` | Check file type/size; Nginx config allows 15 MB for voice |
| "Evaluation stopped unexpectedly" (`failed`) | Evaluation crashed > `EVAL_MAX_ATTEMPTS` or AI timed out repeatedly | Check logs by request ID; ask user to retake; tune `GEMINI_TIMEOUT_MS` / `EVAL_MAX_ATTEMPTS` |
| 429 on AI features | Daily AI quota or follow-up/voice rate limit (shared via MongoDB) | Wait for Kolkata midnight or raise `AI_DAILY_LIMIT` |
| OTP email not delivered | SPF/DKIM/DMARC or SMTP creds; host blocks SMTP ports | Run `npm run send-test-otp -- --email …`, check provider logs, use port 587/2525 relay |
| Sentry not receiving errors | `SENTRY_DSN` unset | Set the secret and redeploy |
| Stale dashboard data | 30 s dashboard cache TTL in MongoDB | Expected; mutations invalidate the user's cache |

---

## 9. Local production-mode verification

```bash
# Compose (requires root .env with strong secrets; see server/.env.example)
docker compose --env-file .env up --build

# Or directly
cd server && NODE_ENV=production … npm start
cd client && VITE_API_BASE_URL= npm run build && npm run preview
```

Health: `curl localhost:5001/api/ready`. Compose serves the SPA on `http://localhost:8080` and proxies `/api`
to the server container. For split-origin testing locally set `VITE_API_BASE_URL=http://localhost:5001` at build time.

## 10. Live coding sandbox

The Live Coding feature is visible as **Coming soon** and ships no sandbox code. `SANDBOX_URL` / `SANDBOX_API_KEY`
are reserved for a future, separately deployed sandbox service. Never run untrusted user code inside the API
container or alongside MongoDB; the sandbox must be isolated infrastructure with its own network and resource limits.
