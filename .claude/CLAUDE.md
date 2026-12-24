# RepresENT Portal

Stack: Next.js 16, Neon Postgres, Drizzle, Better Auth, Vercel. Structure and setup are in `README.md`; requirements are in `docs/SRS.md`.

Gene's general rules are in `.claude/rules/general.md` and always apply. If they conflict with this file, this file wins.

## Database changes

1. Edit the schema in `src/db/schema/<domain>.ts`. Re-export new files from `schema/index.ts`.
2. Run `npm run db:generate -- --name <what_changed>` and read the SQL in `drizzle/`. If it asks whether a column was renamed or created, ask Gene to run it: the prompt needs an interactive terminal.
3. Check that the `DATABASE_URL` endpoint matches `DEV_DB_ENDPOINT`, without printing the URL. Then run `npm run db:migrate` and test on development.
4. Commit the schema, the SQL and `drizzle/meta/` together.
5. Pushing `main` migrates production: `scripts/vercel-build.sh` runs `db:migrate` before the build.

- Never run `drizzle-kit push`.
- Gene runs `npm run db:reset` himself.
- Reference data goes in a custom migration (`npm run db:generate -- --custom --name <what_changed>`), so deploys load it. `npm run db:seed` only creates the superadmin, and deploys don't run it.
- Group names, group types and member order are typed by hand. The video sync must never change them (SRS 6.2).

## Docs to keep in sync

- `docs/SRS.md`: the feature's section, plus a version bump and changelog entry. Environment rules are in NFR-7.
- `README.md`: setup, scripts and structure.
- `.env.example`: any new environment variable.

## Checks before shipping

`npm run lint`, `npx tsc --noEmit` and `npm run build`.
