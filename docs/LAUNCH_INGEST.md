# Production RSS ingest at launch

Recommended stack so feeds stay fresh without manual pulls or HTTP 429 during admin progress.

## Architecture

| Service | Role |
|---------|------|
| **Vercel** | Next.js + daily backup cron (`GET /api/cron/ingest`) |
| **Always-on host** | FastAPI + Redis + Celery **worker** + Celery **beat** |
| **Supabase** | Postgres via `DATABASE_POOLER_URL` + `DATABASE_POOL_MODE=pgbouncer` |

RSS fetching does not require Redis; Redis + workers + beat handle **queuing**, **long pulls**, and **scheduled** ingest.

## One-time setup

### 1. Backend env (`backend/.env`)

Use `backend/.env.supabase.example` as a template. Minimum for launch:

```env
DATABASE_POOLER_URL=postgresql://...
DATABASE_POOL_MODE=pgbouncer
INGEST_API_KEY=<long random>
ADMIN_API_KEY=<long random>
REDIS_URL=redis://...
INGEST_ASYNC_ENABLED=true
INGEST_SCHEDULER_ENABLED=true
RATE_LIMIT_INGEST_PER_HOUR=200
INGEST_INTERVAL_MINUTES_DEFAULT=120
CORS_ORIGINS=["https://khatinews.com","https://admin.khatinews.com"]
SITE_URL=https://khatinews.com
ADMIN_SITE_URL=https://admin.khatinews.com
```

Run four processes (same image / commit):

```bash
# API
uvicorn app.main:app --host 0.0.0.0 --port 8000

# Or Docker against Supabase:
npm run stack:up:supabase
```

Compose starts **api**, **worker**, **beat**, and **redis**. `beat` sets `INGEST_SCHEDULER_ENABLED=true`.

### 2. Vercel env (frontend project)

```env
API_URL=https://your-api-origin
INGEST_API_KEY=<same as backend>
CRON_SECRET=<random bearer for Vercel Cron>
```

`frontend/vercel.json` already schedules **daily** ingest (~midnight Bangladesh). That is a **backup** if beat misses a tick and keeps Supabase active on free tier.

### 3. After deploy

1. Open **admin** → RSS ingest → confirm schedule shows **Celery beat** and **Every 2 hours** (migration `016_ingest_interval_2h_launch.sql` / config default).
2. **Recent fetches** should show `automatic` runs about every 2 hours.
3. Optional: set **Every hour** in admin when stable.

## Defaults in code

| Setting | Launch default |
|---------|----------------|
| `ingest_interval_minutes` in DB | **120** (2h); admin allows 15m–24h |
| `RATE_LIMIT_INGEST_PER_HOUR` | **200** for `POST /api/v1/ingest` |
| `GET /api/v1/ingest/jobs/*` | Per-minute public API limit (admin polling safe) |

## Do not rely on

- API-only inline ingest on serverless for the full BD catalog (timeouts).
- Manual **Pull now** as your only schedule.
- Hourly Vercel cron as primary (use beat instead).

## CLI fallback (optional)

On any machine with `backend/.env`:

```bash
npm run ingest:backend
```

Bypasses HTTP rate limits; useful for one-off recovery.

See also: `docs/DEPLOYMENT.md`, `docs/SUPABASE_HOSTED.md`.