# RepresENT Portal

Crew portal for RepresENT, a K-pop dance cover crew. The code has been reset to its foundation, and features are being rebuilt one at a time. The spec is [docs/SRS.md](docs/SRS.md).

Stack: Next.js 16 (App Router, Cache Components) · Neon Postgres · Drizzle · Better Auth (Google sign-in) · Tailwind + shadcn/ui.

## Quick start

```bash
cp .env.example .env      # fill in DATABASE_URL (the development branch), the YouTube vars and the sign-in vars
npm install
npm run db:reset          # drops every table and enum, then pushes the schema (destructive; development branch only)
npm run db:seed           # loads groups and the first admin (BOOTSTRAP_ADMIN_EMAIL); safe to re-run
npm run dev
```

`DATABASE_URL` in `.env` must point at the Neon `development` branch, never `production`. Get it with `neon connection-string development --pooled`. See SRS NFR-7 for how the branches are used and refreshed.

## Environment

`DATABASE_URL` (Neon), `YOUTUBE_API_KEY` and `YOUTUBE_CHANNEL_HANDLE` (the home page channel dashboard), and the sign-in variables below. See [.env.example](.env.example) and SRS section 2.2. In production, set them in Vercel; Vercel's Preview environment uses the `development` branch for `DATABASE_URL`.

### Google sign-in

1. In Google Cloud Console, create an OAuth client of type Web application. Add the redirect URI `http://localhost:3000/api/auth/callback/google`, plus `https://<your-domain>/api/auth/callback/google` for production.
2. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
3. Set `BOOTSTRAP_ADMIN_EMAIL` to the first admin's Google email and run `npm run db:seed`. Anyone else signs in to ask to join, and an admin approves them on `/members` (SRS 6.4, 6.5).
4. For the calendar page (SRS 6.6): in the same Google Cloud project, enable the Google Calendar API. On the OAuth consent screen, add the scopes `https://www.googleapis.com/auth/calendar.calendarlist.readonly` and `https://www.googleapis.com/auth/calendar.events.freebusy`, and publish the app to Production. Leave it unverified: members see a one-time warning, and in Testing mode Google expires calendar access every 7 days.

## Project structure

```
src/
  app/                 routing only; keep pages thin
  features/<domain>/   UI for one domain (added as features are rebuilt)
  components/          shared UI: ui/ (shadcn, via `npx shadcn add`), layout/, common/
  server/              the only code that touches the database or secret-keyed APIs (SEC-1)
  db/                  Drizzle client, schema/ (one file per domain) and seed/ (reference data)
  lib/                 framework-free helpers usable anywhere
scripts/               db:reset, db:seed
docs/                  SRS.md (requirements); ui/<page>.html: UI options per page
```

Imports only point down: `app → features → components, lib` and `app, features → server → db, lib`. ESLint enforces this (`eslint.config.mjs`). Type-only imports are always allowed.

### Adding a feature

1. Specify it in `docs/SRS.md`.
2. Tables go in `src/db/schema/<domain>.ts`, re-exported from `schema/index.ts`.
3. Add `src/server/<domain>/queries.ts` and `actions.ts`.
4. Add UI in `src/features/<domain>/components/`.
5. Add the route under `src/app/`.

Scripts: `db:reset` (drop everything, then push the schema), `db:seed` (load groups and the first admin, safe to re-run), `db:studio`.
