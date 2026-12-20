# Invoqube mobile

Native iOS and Android app for Invoqube, built with Expo (SDK 58) and Expo Router. It talks to the same Django API as the web frontend.

## Run

1. Start the backend from the repo root: `docker compose up --build`, then `./manage.sh seed` for test data.
2. Add your computer's LAN IP to `DJANGO_ALLOWED_HOSTS` in the backend `.env`, otherwise Django rejects the phone's requests with 400. Restart the backend afterwards (`docker compose up -d backend`).

   The app talks to Django directly on port 8000. Locally nginx (port 80) exits on start, because `nginx.conf` proxies to a `frontend` service that the local `docker-compose.yml` does not have.
3. In `mobile/`:
   ```bash
   npm install
   cp .env.example .env.local   # set EXPO_PUBLIC_API_URL to http://<your LAN IP>:8000
   npm start                    # scan the QR code with Expo Go
   ```
4. Log in with a seeded user, e.g. `test@test.com` / `testpass123`.

The repo path contains a `:` (`FRI26:27`), which breaks `npx expo ...`. Use the npm scripts, or call the CLI directly: `node node_modules/expo/bin/cli <command>`.

## Checks

```bash
npm run typecheck
npx -y expo-doctor
```

## Structure

- `src/app/` holds the routes (Expo Router). `_layout.tsx` is the root stack: it shows `login` and `register` when signed out, and the tabs plus the invoice screens when signed in.
- `src/app/(tabs)/` holds the bottom tabs, which mirror the web pages: Home (`index.tsx`, the dashboard), Invoices (search and status filter), Analytics, Schedule and Account (profile, avatar, log out).
- `src/app/invoices/` holds `new.tsx`, `[id]/index.tsx` (detail: share PDF, mark as paid, and edit or delete for drafts) and `[id]/edit.tsx`.
- Schedule shows appointments and invoice due dates on a month calendar. `src/app/appointments/` holds the add and edit screens (edit also deletes). Appointments come from `/api/appointments/`.
- `src/components/` holds the shared UI: `ui.tsx` (cards, buttons, fields, stat cards), `InvoiceCard`, `InvoiceForm` (shared by new and edit) and `DateField`.
- `src/lib/api.ts` is the API client. It keeps the JWT access and refresh tokens in `expo-secure-store`, sends `Authorization: Bearer`, and refreshes the access token once on a 401. The signed-in user's id comes from the access token's `user_id` claim.
- `src/lib/session.tsx` holds the signed-in state. `src/lib/useApi.ts` loads a GET endpoint each time a screen gains focus.
- `src/app/invoices/[id]/index.tsx` downloads the invoice PDF through the single-use `pdf-link` URL and opens the native share sheet.
