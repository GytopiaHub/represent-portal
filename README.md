# RepresENT Portal

Crew portal for RepresENT, a K-pop dance cover crew. The code has been reset to its foundation, and features are being rebuilt one at a time. The spec is [docs/SRS.md](docs/SRS.md).

Stack: Next.js 16 (App Router, Cache Components) · Neon Postgres · Drizzle · Better Auth (Google sign-in) · Tailwind + shadcn/ui.

## Quick start

```bash
cp .env.example .env      # fill in DATABASE_URL and DEV_DB_ENDPOINT (development branch), the YouTube vars and the sign-in vars
npm install
npm run db:reset          # drops every table and enum, then runs the migrations (destructive, development only)
npm run db:seed           # creates the superadmin (SUPERADMIN_EMAIL); safe to re-run
npm run dev
```

## Environment

`DATABASE_URL` and `DEV_DB_ENDPOINT` (the Neon `development` branch), `YOUTUBE_API_KEY` and `YOUTUBE_CHANNEL_HANDLE` (the channel dashboard at `/dashboard`, and the YouTube link on the landing page), `CRON_SECRET` (the daily video sync), and the sign-in variables below. See [.env.example](.env.example) and SRS section 2.2. In production, set them in Vercel, except `DEV_DB_ENDPOINT` and `SUPERADMIN_EMAIL`, which only local scripts read. Vercel's Production `DATABASE_URL` is the production branch and its Preview `DATABASE_URL` is the `development` branch. Vercel also needs access to System Environment Variables turned on, because the build reads `VERCEL_ENV`.

### Daily video sync

The dashboard reads the channel's official covers from Postgres, with the credits found in their descriptions (SRS 6.1). In production, Vercel Cron refreshes them every day between 06:00 and 06:59 Singapore time (`vercel.json`, in UTC). It doesn't run locally or on previews. Admins can also press Sync now on the dashboard, for example after a deploy that changes what the sync stores. To run it without signing in:

```bash
curl -H "Authorization: Bearer <CRON_SECRET>" http://localhost:3000/api/cron/sync-videos
```

Generate the secret with `openssl rand -hex 32`. In production, set it in Vercel before deploying, and use your own domain in the command. Runs are listed under Cron Jobs in the Vercel project. See SRS 6.1.

### Groups

Migrations load the groups, and the video sync keeps them current: it links each cover to a group, adds new groups and joiners from the K-pop Wiki, and hides members who leave. It never changes names or order already in the database. Sync now names any cover it couldn't link. If that's a soloist, unit or survival show, add it to `OTHER_NAMES` in `src/lib/groups.ts`. To correct a name or the order, write a migration with `npm run db:generate -- --custom --name <what_changed>`. See SRS 6.2.

### Google sign-in

1. In Google Cloud Console, create an OAuth client of type Web application. Add the redirect URI `http://localhost:3000/api/auth/callback/google`, plus `https://<your-domain>/api/auth/callback/google` for production.
2. Set `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET`, `BETTER_AUTH_URL` and `BETTER_AUTH_SECRET` (`openssl rand -base64 32`).
3. Set `SUPERADMIN_EMAIL` to the superadmin's Google email and run `npm run db:seed`. The superadmin has full access, doesn't show on `/members` and can't be demoted there. For production, run the seed against the production branch once the deploy is live. Everyone else needs an invite link, which admins make on `/members` (SRS 6.4, 6.5).
4. For the calendar page (SRS 6.6): in the same Google Cloud project, enable the Google Calendar API. On the OAuth consent screen, add the scopes `https://www.googleapis.com/auth/calendar.calendarlist.readonly` and `https://www.googleapis.com/auth/calendar.events.freebusy`, and publish the app to Production. Leave it unverified: members see a one-time warning, and in Testing mode Google expires calendar access every 7 days.

### Crew list

`/members` lists everyone credited on the channel. Their names, handles and emails are personal data and this repo is public, so the starting list is a JSON file kept outside the repo. `scripts/import-crew.ts` describes its shape.

```bash
npm run crew:import -- <path to crew.json>
```

It prints the database and the counts first, and needs `--production` for anything but the development branch. Once the list has people in it, a second run changes nothing. `--merge` adds only the people who are missing, and skips handles kept as someone's old one. For production, run it once the deploy is live, with `DATABASE_URL` set to the production branch for that one command. After that, admins manage the list on `/members`.

`npm run crew:prune` lists the people in Past credits who were never a dancer, and `npm run crew:prune -- --apply` removes them. Run it after a sync, with the same `--production` guard. Take them out of the import file too, or `--merge` brings them back.

To add someone to the portal, open them on `/members`, enter their Google email and send them the link. The portal doesn't send email.

## Project structure

```
src/
  app/                 routing only; keep pages thin
  features/<domain>/   UI for one domain (added as features are rebuilt)
  components/          shared UI: ui/ (shadcn, via `npx shadcn add`), layout/, common/
  server/              the only code that touches the database or secret-keyed APIs (SEC-1)
  db/                  Drizzle client, and schema/ (one file per domain)
  lib/                 framework-free helpers usable anywhere
scripts/               db:reset, db:seed, crew:import, crew:prune, the Vercel build
drizzle/               generated SQL migrations; commit them, never edit one that has been merged
docs/                  SRS.md (requirements); ui/<page>.html: UI options per page
```

Imports only point down: `app → features → components, lib` and `app, features → server → db, lib`. ESLint enforces this (`eslint.config.mjs`). Type-only imports are always allowed.

### Adding a feature

1. Specify it in `docs/SRS.md`.
2. Tables go in `src/db/schema/<domain>.ts`, re-exported from `schema/index.ts`. Then follow "Changing the database" below.
3. Add `src/server/<domain>/queries.ts` and `actions.ts`.
4. Add UI in `src/features/<domain>/components/`.
5. Add the route under `src/app/`.

### Changing the database

1. Edit the schema in `src/db/schema/`.
2. Run `npm run db:generate -- --name add_songs` and read the SQL it writes to `drizzle/`.
3. Run `npm run db:migrate` to apply it to the `development` branch, then build and test the feature.
4. Commit the schema, the SQL and `drizzle/meta/` together.
5. Merging to `main` and pushing applies it to production: the Vercel build runs the migration before it builds the app.

The live code keeps running on the new schema until the build finishes, so add first and remove later. See SRS NFR-7. Don't use `drizzle-kit push`: it changes the database without leaving a migration.

Scripts: `db:generate` (write a migration from schema changes), `db:migrate` (apply migrations), `db:reset` (drop everything, then run the migrations; development only), `db:seed` (create the superadmin, safe to re-run), `crew:import` (load the crew list from a private file), `crew:prune` (remove Past credits people who never danced; dry run without `--apply`), `db:studio`.
