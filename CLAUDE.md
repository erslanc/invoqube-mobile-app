# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

Invoqube is an invoice management system for small businesses and sole traders: users can create invoices, track their status, download PDFs and view analytics. The README is in Slovenian. The monorepo has a Django backend (`backend/`) and a Next.js frontend (`frontend/`), with nginx in front.

## Commands

### Backend (runs in Docker)
```bash
cp .env.example .env              # first time only; the compose file reads .env
docker compose up --build         # db (postgres:17) + redis + backend (:8000) + nginx (:80)
./manage.sh <cmd>                 # = docker exec -it backend python manage.py <cmd>
./manage.sh makemigrations
./manage.sh seed                  # loads test users and invoices (user/management/commands/seed.py)
./pytest.sh                       # = docker compose exec backend pytest
./pytest.sh billing/tests.py::test_name   # run a single test
```
- On startup, the container's `entrypoint.sh` waits for the DB, runs `migrate` and then starts gunicorn. `./backend` is bind-mounted, but gunicorn does not auto-reload, so restart the container to pick up code changes.
- `pytest.ini` uses `--reuse-db --nomigrations`. Add `--create-db` after schema changes. Tests live in `billing/tests.py` (invoice authorization, API error codes, analytics cache), `backend/tests.py` (health check, HTTPS behind a proxy) and `user/tests.py`.
- `django-linear-migrations` is installed, so each app's `migrations/max_migration.txt` must name the latest migration. `makemigrations` updates it. When resolving migration conflicts, use `./manage.sh rebase_migration <app>`.

### Frontend
```bash
cd frontend
npm install
npm run dev      # :3000
npm run build
npm run lint
```
The local `docker-compose.yml` has no frontend service, so run the frontend with `npm run dev`. Required env vars (see `frontend/env.txt`): `NEXT_PUBLIC_API_URL`, `NEXT_PUBLIC_API_HOST`, `NEXT_PUBLIC_HOST_NAME`, `ACCESS_TOKEN_EXPIRY` and `REFRESH_TOKEN_EXPIRY` (both in seconds, used as cookie `maxAge`), and `COOKIE_SECURE` (`true` only where the site is served over HTTPS; browsers drop secure cookies on plain HTTP). `SITE_URL` is the public base URL (e.g. `https://invoqube.example`), read at runtime, not at build time. Set it wherever the frontend runs behind a reverse proxy, and leave it empty in dev.

### Mobile (`mobile/`)
Expo SDK 58 app with Expo Router, the native client required for the EMP course. See `mobile/README.md` and `mobile/AGENTS.md`. `npx expo` fails because the repo path contains `:`, so use `npm start` / `npm run typecheck` or `node node_modules/expo/bin/cli <cmd>`. `EXPO_PUBLIC_API_URL` (in `mobile/.env.local`) must be the computer's LAN IP with port 8000 (`http://<LAN IP>:8000`; locally nginx exits because `nginx.conf` needs the `frontend` service), and that IP must be in `DJANGO_ALLOWED_HOSTS`. Auth uses the same `/api/auth/login/` and `token/refresh/` endpoints as the web app, with tokens in `expo-secure-store` instead of cookies.

## Architecture

### Backend: two API stacks side by side
- **Auth goes through DRF + dj-rest-auth + allauth + simplejwt**, under `/api/auth/` (`user/urls.py`): register, login, logout, `token/refresh/`, `edit/` and user detail by UUID. The custom `user.User` model uses email as `USERNAME_FIELD` and has no username. Custom register/login serializers live in `user/serializers.py`.
- **All business endpoints use django-ninja**. A single `NinjaAPI(auth=JWTAuth())` in `backend/urls.py` mounts `billing.api.router` at `/api/invoices`, `billing.analytics.api.analytics_router` at `/api/analytics` and `scheduling.api.router` at `/api/appointments`. Add new feature routers there. Request and response shapes are Pydantic/ninja schemas in `schemas.py`, not DRF serializers. Return errors with `raise HttpError(status, msg)`. A `return 4xx, {...}` tuple needs that status in the route's `response=` dict, otherwise ninja raises `ConfigError` and the client gets a 500.
- `backend/auth.py` `JWTAuth` validates simplejwt tokens from the `Authorization: Bearer` header only. A missing or invalid token gets a 401. Inside handlers, the user is `request.auth`.
- `GET /api/health` (`backend/health.py`, no auth) checks the DB and the cache and returns 200, or 503 with `"error"` per failing check. Error details go to the log only.
- **Invoices are scoped to their creator.** Load a single invoice with `get_user_invoice(request, invoice_id)` in `billing/api.py`, which returns 404 for other users' invoices. Filter querysets with `created_by=request.auth`. `billing/tests.py` covers this.

### Scheduling (`scheduling/`)
- `Appointment` (client name/address, description, `starts_at`) belongs to `owner`. CRUD under `/api/appointments/`, scoped to the owner with `get_user_appointment` (404 for others). `starts_at` must carry a UTC offset. `GET /` takes optional `start`/`end` filters. Tests in `scheduling/tests.py`.

### Billing domain (`billing/`)
- `Invoice` → `InvoiceItem` (`related_name="items"`), `Payment`, `InvoiceAuditLog` and `InvoicePDFToken`. `total_amount` is computed in Python from items, not stored.
- Invoice numbers come from `generate_invoice_number()` as a per-year sequence (`INV-YYYY-0001`). The field is `editable=False`.
- Only `draft` invoices can be edited (`Invoice.can_edit()`, enforced in `update_invoice`). Status values: draft/sent/paid/overdue/cancelled.
- **PDF flow:** an authenticated `GET /api/invoices/{id}/pdf-link` creates a single-use `InvoicePDFToken` with a 60s TTL and returns a URL to `/{id}/pdf/download?token=...`. The download endpoint is `auth=None`. It marks the token as used and renders `templates/invoice_pdf.html` with WeasyPrint (`billing/services.py`). The backend Dockerfile installs the pango/cairo system libs WeasyPrint needs.
- **Caching:** when `REDIS_URL` is set (the compose files set it to the `redis` service), Django's default cache is Redis. Otherwise it falls back to the in-memory cache. `GET /api/analytics/` is cached per user (`billing/analytics/cache.py`, 5 min TTL). `billing/signals.py` clears it on every `Invoice`/`InvoiceItem` save or delete. Writes through `QuerySet.update()` or `bulk_create` skip signals, so call `invalidate_analytics()` after them.
- `views.py` / `serializers.py` in billing are leftovers. Celery, Channels and daphne are installed but not used yet (Redis is available if you need a broker or channel layer). The "daily overdue reminder" feature in the README is not implemented.

### Frontend (Next.js 16 App Router, React 19, Tailwind 4, zustand)
- **Auth tokens live in httpOnly cookies set by server actions** in `src/app/lib/actions.ts` (`session_access_token`, `session_refresh_token`, `session_userid`). `getAccessToken()` refreshes through `/api/auth/token/refresh/` when the access cookie has expired.
- `src/proxy.ts` is the Next 16 replacement for `middleware.ts`. It redirects to `/login` when there is no token, for every route except the public ones in its `matcher`. Update that matcher when adding public pages. Build redirect URLs there from `SITE_URL`, not from `request.url`: in production `request.url` holds Next's own listen address (`localhost:3000`), so behind nginx it would send the browser there.
- All backend calls go through `src/app/services/apiServices.ts`, an axios instance on `NEXT_PUBLIC_API_URL` that attaches `Bearer` from `getAccessToken()`. Use `postWithoutToken` for login and register. Shared types are in `src/app/lib/types.ts`.
- Pages: `dashboard`, `invoices` (list / `new` / `[id]` / `[id]/edit`), `analytics`, `account`, `schedule`, `login`, `register`. Modal state uses zustand hooks in `src/app/hooks/`.
- `MOBILE_OPTIMIZATION_PLAN.md` is the plan for responsive and mobile UI work.

## Deployment
- `.github/workflows/deploy-pipeline.yml` runs on pushes to `release/**`. It builds and pushes `invoqube-backend` and `invoqube-frontend` images to Docker Hub, copies `docker-compose.deploy.yml` and `nginx.conf` to the VPS, writes `.env.backend` / `.env.frontend` from secrets, then runs `docker compose pull && up -d`. The backend test job is commented out.
- nginx routes `/api/` and `/uploads/` to `backend:8000` and everything else to `frontend:3000`.
- `frontend/Dockerfile` hardcodes `NEXT_PUBLIC_*` values (a production IP) at build time, because `NEXT_PUBLIC_*` vars are inlined at build time.
- `backend/backend/settings.py` gets all deploy-specific values from env vars (see `.env.example`). `DJANGO_SECRET_KEY` is required. `DEBUG` defaults to off. `DJANGO_ALLOWED_HOSTS`, `DJANGO_CORS_ALLOWED_ORIGINS` and `DJANGO_CSRF_TRUSTED_ORIGINS` are comma-separated lists. `WEBSITE_URL` is the public base URL for uploaded-file links (empty gives relative URLs). `DJANGO_SECURE_COOKIES` sets the secure flag on Django's session/CSRF cookies. `SECURE_PROXY_SSL_HEADER` trusts nginx's `X-Forwarded-Proto`. When adding a backend env var, also add it to `.env.example` and to the `.env.backend` step in the deploy workflow.
- Media: `upload_to` paths start with `uploads/` and `MEDIA_URL` is `/`, so files are served at `/uploads/...` from `DJANGO_MEDIA_ROOT` (default: the backend dir). `collectstatic` writes to `DJANGO_STATIC_ROOT` (default `backend/staticfiles`). Logs go to stdout at `DJANGO_LOGLEVEL`.
