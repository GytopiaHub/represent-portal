# RepresENT Portal — Software Requirements Specification

**Version:** 3.27 · **Date:** 2026-12-24 · **Audience:** Claude (implementation agent) and RepresENT admins

> **Changelog**
> - **v3.27:** The My covers tab counts the boy groups and girl groups the viewer has covered (section 6.1).
> - **v3.26:** Each group has a type: boy, girl, co-ed or genderless. It shows on the groups page, and the sync sets it for groups it adds (sections 6.2, 6.3).
> - **v3.25:** Member names on the groups page follow the dashboard's character format: capitals, with no spaces or punctuation, and no surname where the dashboard leaves it out (section 6.2). Search ignores spaces and punctuation in member names (section 6.3).
> - **v3.24:** Removed ENHYPEN, which the crew hasn't covered (section 6.2). The sync adds it if a cover is posted.
> - **v3.23:** Every cover is linked to a group. The video sync matches each title to a group, adds groups it hasn't seen from the K-pop Wiki, and adds or hides members as line-ups change, without touching the names and order typed by hand (sections 6.1, 6.2). Ten groups added. Migrations replace the groups seed file, and `db:seed` only creates the superadmin. In production, press Sync now once after this deploys.
> - **v3.22:** Your covers moved from `/profile` to a My covers tab on the dashboard (section 6.1), beside a RepresENT tab with the channel as before. It has the same two tiles, with the covers grouped by year. `/profile` is the plain card again (section 6.4). UI option C chosen in `docs/ui/home-v3.html`.
> - **v3.21:** Members see the covers they danced in on `/profile`, with their character or Backup, and tiles for their covers all time and this year (section 6.4). The profile card is now a slim strip above them. UI option D chosen in `docs/ui/profile-v2.html`. The person panel on `/members` uses the same list.
> - **v3.20:** Only dancer credits are stored. Editors, videographers and other roles are no longer saved by the sync (section 6.1). `npm run crew:prune` removes people in Past credits who were never a dancer (section 6.5); it is run by hand, not by deploys.
> - **v3.19:** Credits read a handle written without the @ after `ig:`, and keep a character line with no handle when the rest of the cast has handles (section 6.1). Three dancers missing from UNCHILD, TAKE MY HAND and GOOD SO BAD now show.
> - **v3.18:** Only official covers are stored. The sync no longer saves side cams, vlogs and other extras, and deletes the ones already stored (section 6.1). The person panel on `/members` lists covers only (section 6.5).
> - **v3.17:** `/members` is as wide as the other pages, and the list and the person panel share it 55 / 45 (section 6.5). Old handles show under the current one.
> - **v3.16:** Only dancers count as being in a video. Other roles are still stored but no longer shown on dashboard covers or `/members` (sections 6.1, 6.5), and the role filter on a person's videos is gone.
> - **v3.15:** Admins can sync from YouTube at any time with a Sync now button on the dashboard (section 6.1). On `/members`, the list is the wide column again and the person panel the narrow one (section 6.5).
> - **v3.14:** Video credits. The daily sync reads who did what from each video's description (section 6.1). Dashboard covers list their credits, and `/members` shows each person's videos and roles, with a way to merge duplicate people and link unmatched handles (section 6.5). UI options C (covers) and B (person) chosen in `docs/ui/credits.html`.
> - **v3.13:** The channel's videos are stored in Postgres and synced from YouTube once a day by a Vercel cron job (section 6.1), in place of an hourly cached fetch. Added `CRON_SECRET`.
> - **v3.12:** The person panel on `/members` (section 6.5) is simpler. Edit, New link, Cancel invite, Unlink account and Move to past credits are in a three-dot menu, and cancelling an invite asks first.
> - **v3.11:** Admins and the superadmin can unlink a Google account from a person (section 6.5). It removes the account's access, and the person can be invited again.
> - **v3.10:** Admins stand out in the crew list (section 6.5) with a crown, a ring and an Admin badge. The crown joins the doodles (section 5.1).
> - **v3.9:** The crew list (section 6.5) shows linked people first, then invited, then everyone else.
> - **v3.8:** Joining is by invite (sections 6.4, 6.5, 6.8). A new `crew` table lists everyone credited on the channel, each with an Instagram name that an admin can link to one Google account through an invite link. Members and Past credits replace the Members and Requests tabs, and uninvited Google accounts can no longer sign up. `npm run crew:import` loads the starting list from a private file, so production needs one run after this deploys. UI option E chosen in `docs/ui/members-v2.html`.
> - **v3.7:** `BOOTSTRAP_ADMIN_EMAIL` is now `SUPERADMIN_EMAIL`, to match the role. The Google buttons on the landing page (section 6.7) and calendar page (section 6.6) work again after a failed or slow request, or after pressing Back from Google.
> - **v3.6:** New `superadmin` role (sections 6.4, 6.5) for the `BOOTSTRAP_ADMIN_EMAIL` account. It has every admin permission, is left out of the members list and can't be demoted by an admin. Only `db:seed` grants it, so production needs one seed run after this deploys.
> - **v3.5:** Dropdowns use a themed `Select` (section 5.1) in place of the browser's own. Work hour times on the calendar page (section 6.6) are now dropdowns in 15 minute steps.
> - **v3.4:** Weeks on the calendar page (section 6.6) start on Monday, in the month grid and in the work hours day buttons.
> - **v3.3:** Free time on the calendar page (section 6.6) is counted between 9am and 10pm, in place of 8am to midnight. Busy times outside those hours still show.
> - **v3.2:** The calendar page (section 6.6) covers the next 365 days, up from 30. Google's free/busy times are read in 30-day windows, and the month name is now a dropdown that jumps to any month in the range. The settings sheet says that events marked Free in Google don't count.
> - **v3.1:** Schema changes are now SQL migrations in `drizzle/`, made with `db:generate` and applied with `db:migrate`, in place of `drizzle-kit push` (NFR-7). Local work and Vercel previews use a Neon `development` branch. The Vercel production build migrates the production database before it builds. `db:reset` only runs on the endpoint in the new `DEV_DB_ENDPOINT` variable.
> - **v3.0:** The portal is private. A public landing page (section 6.7) takes `/`, with a Log in with Google button; the dashboard moved to `/dashboard`. The dashboard, groups, calendar, members and profile pages need a session: `src/proxy.ts` turns away visitors with no session cookie, and each page checks the session on the server (SEC-1). Signed-out visitors go to `/`, pending accounts to `/profile`. Dashboard and Groups tabs show only to approved members. `/login` redirects to `/`. UI option A chosen in `docs/ui/landing.html`.
> - **v2.14:** The calendar page (section 6.6) shows busy and free time only. Members pick which Google calendars count, and the app reads them with the calendar list and free/busy scopes in place of `calendar.events.readonly`, so it never sees event titles. Members can also set weekly work hours in the app, which count as busy even when Google is empty. New tables `calendar_settings`, `calendar_sources` and `work_blocks`. UI option A chosen in `docs/ui/calendar-v2.html`.
> - **v2.13:** New `/calendar` page (section 6.6), where an approved member connects their own Google Calendar and sees the next 30 days in a month grid. The app asks for read-only calendar access only when the member presses Connect, and stores Google tokens encrypted. Adding the scope means the Google consent screen is published unverified (section 6.4). A Calendar tab shows for approved members, and the nav's `adminLinks` slot is now `memberLinks` (section 5.2). UI option D chosen in `docs/ui/calendar.html`.
> - **v2.12:** Admins can't change their own role (section 6.5). Their own row on `/members` shows a role badge instead of the toggle, and `setRole` refuses it.
> - **v2.11:** Roles moved from env email lists into the `user` table (section 6.4). Anyone can sign in with Google to ask to join and starts as a pending member. New admin-only `/members` page to approve or reject requests and change roles (section 6.5), reached from a Members tab in the top bar that only admins see. UI option C chosen in `docs/ui/members.html`. `db:seed` creates the first admin from `BOOTSTRAP_ADMIN_EMAIL`; `ADMIN_EMAILS` and `MEMBER_EMAILS` are gone.
> - **v2.10:** Sign-in moved onto `/profile` (section 6.4): signed out, it shows the sign-in card, so the Profile tab stays marked. `/login` is gone and redirects to `/profile`.
> - **v2.9:** Added Google sign-in with Better Auth and two roles, admin and member, set by email lists in env vars (section 6.4). New `/login` and `/profile` pages, UI option A chosen in `docs/ui/login.html`. The dashboard and groups pages stay public for now.
> - **v2.8:** Group photos on the groups page (section 6.3) use a fixed 4:3 frame. Portrait photos show whole over a blurred copy of themselves instead of being cropped through faces.
> - **v2.7:** The groups page (section 6.3) is now a casual browse page: no summary tiles, no member positions, and each group and member shows their latest comeback photo from the K-pop Wiki on Fandom, with initials as the fallback. UI option A chosen in `docs/ui/groups-v2.html`.
> - **v2.6:** Added the groups page (section 6.3) at `/groups` and a shared top bar linking the pages (section 5.2). UI option E chosen in `docs/ui/groups.html`. UI option pages now show five options.
> - **v2.5:** Added groups and their members as reference data for the member allocation list (section 6.2), with a `db:seed` script. SEC-4 now allows public artist reference data.
> - **v2.4:** The channel dashboard counts official covers only. Side cams, relay dances, vlogs and other extras are dropped by a title rule (section 6.1).
> - **v2.3:** Replaced the dashboard's Overview, Videos and Year tabs with a single view driven by a period control (section 6.1). UI option A chosen in `docs/ui/home-v2.html`.
> - **v2.2:** Added the Year tab to the channel dashboard (section 6.1).
> - **v2.1:** Added the channel dashboard (section 6.1) as the home page, fed by the YouTube Data API. Added `YOUTUBE_API_KEY` and `YOUTUBE_CHANNEL_HANDLE`. UI option C chosen in `docs/ui/home.html`.
> - **v2.0:** Reset the code to its foundation so features can be rebuilt and re-specified one at a time. This document now covers only the architecture. Feature requirements (roles, functional requirements, data model, jobs, routes, build plan, acceptance criteria) were removed, and each one is added back as its feature is rebuilt. Google OAuth (Auth.js) is deferred and will be added later. The only environment variable is the Neon connection string. The full v1.4 spec is in git history at `ed5875a`.
> - **v1.4:** Added `docs/ui/`, which holds one HTML page of UI options per app page.
> - **v1.3:** Added read-only **Visitor** access for people who aren't signed in.
> - **v1.2:** The GitHub repo is **public**, so Vercel Hobby can deploy it. Added public-repo rules.
> - **v1.1:** Stack changed from Vite + React + Supabase to **Next.js (App Router) + Neon Postgres + Drizzle ORM** on Vercel. Authorization moved from Postgres RLS to a server-side authorization layer.
> - **v1.0:** Initial spec.

---

## 1. Introduction

### 1.1 Purpose
This document specifies the requirements for the **RepresENT Portal**, a web app for RepresENT, a K-pop dance cover crew. It is the source of truth for building the app. When anything is unclear, follow this document and record the decision here.

### 1.2 Product summary
A crew portal where members run song covers (crews, recruiting, scheduling), browse the cover catalogue and see their own history and stats. Features are being rebuilt one at a time, and each is specified in this document as it is rebuilt.

### 1.3 Scale & constraints
- **Users:** fewer than 30 members (this is a design assumption, not a hard cap).
- **Cost:** must run entirely on **free tiers**.
- **Default time zone:** `Asia/Singapore`. Store all times in UTC and display them in the user's local time zone.
- **Devices:** fully responsive. Mobile-first, because most members will use phones.

---

## 2. Technology & Hosting

| Layer | Choice | Notes |
|---|---|---|
| Framework | **Next.js (App Router) + TypeScript** | Server Components for reads. Server Actions for mutations. Route Handlers (`app/api/**`) for JSON endpoints. |
| Database | **Neon Postgres** (Free plan) | `@neondatabase/serverless` driver. |
| ORM / migrations | **Drizzle ORM + drizzle-kit** | Schema lives in `src/db/schema/` (one file per domain, re-exported from `index.ts`). Migrations are generated into `drizzle/` (NFR-7). |
| Auth | **Better Auth** (Google provider, Drizzle adapter) | Database sessions in our own Neon tables (section 6.4). |
| Validation | **Zod** | Validate every Server Action and Route Handler input. Install it with the first feature that takes input. |
| UI | Tailwind CSS + shadcn/ui | Add components with `npx shadcn add <name>` as features need them. |
| Client data | Server Components + `revalidatePath`/`revalidateTag` | |
| Hosting | **Vercel Hobby** (free) | Personal, non-commercial use fits Hobby terms. |

### 2.1 Free-tier considerations (must handle)
1. **Neon scale-to-zero:** compute suspends after 5 minutes idle. The first request after that adds a short cold-start delay. This is acceptable; show loading skeletons. Never store images or video in the database; store URLs only.
2. **Vercel Hobby:** functions have execution time limits. Keep each request's work short.

### 2.2 Environment variables
| Variable | Purpose |
|---|---|
| `DATABASE_URL` | Neon pooled connection string. Production uses the production branch; `.env` and Vercel's Preview environment use the `development` branch (NFR-7). |
| `DEV_DB_ENDPOINT` | Endpoint ID (`ep-...`) of the `development` branch. Local only. `npm run db:reset` refuses to run on any other database. |
| `YOUTUBE_API_KEY` | YouTube Data API v3 key. Server only; never sent to the browser or put in a URL. Restrict it to the YouTube Data API v3 in Google Cloud Console. |
| `CRON_SECRET` | Protects `/api/cron/*` (section 6.1). Vercel sends it with each cron request. Generate with `openssl rand -hex 32`. Use a different value in each environment, and redeploy after changing it. |
| `BETTER_AUTH_SECRET` | Signs session cookies. Generate with `openssl rand -base64 32`. Use a different value in each environment. |
| `BETTER_AUTH_URL` | The app's own URL, e.g. `http://localhost:3000`. |
| `GOOGLE_CLIENT_ID`, `GOOGLE_CLIENT_SECRET` | Google OAuth client of type Web application. Redirect URI: `<BETTER_AUTH_URL>/api/auth/callback/google`. |
| `SUPERADMIN_EMAIL` | Google email of the superadmin. Only `npm run db:seed` reads it (section 6.5); the app never does. |
| `YOUTUBE_CHANNEL_HANDLE` | Handle of the channel the dashboard reports on, e.g. `@Repres_ENT`. Resolved to the channel ID at runtime. If the handle is renamed on YouTube, update this. |

---

## 3. Security & Privacy

- **SEC-1 Data access layer:** all database access, and every call to a third-party API that needs a secret, goes through `src/server/**` (files there import `server-only`). Client components never import the DB client. ESLint enforces the import layering (`eslint.config.mjs`). Pages that need a signed-in user call `requireUser()`, `requireAdmin()` or `requireSignedIn()` from `src/server/auth/session.ts`; hiding UI is never the only check. `src/proxy.ts` also redirects portal paths to `/` when there is no session cookie, but it never reads the database, so it is a convenience and not the check.
- **SEC-2 Secrets:** all secrets live in environment variables (Vercel in production, `.env` locally), never in code.
- **SEC-3 Mutations:** Server Actions get built-in CSRF protection from Next.js. Any custom POST route handlers check `Origin`.
- **SEC-4 Public repository:** the source code is public, so:
  - **Never commit secrets.** `.env*` is in `.gitignore` except `.env.example`, which holds variable names only.
  - Enable **GitHub secret scanning + push protection** and **Dependabot** alerts on the repo.
  - Seed data and fixtures use **fictional** people only. No real names, emails or personal data in the repo, issues or commit messages.
  - **Exception:** public artist reference data (K-pop group names and idol stage names, as already public on YouTube) may be committed. Crew members' names, social handles and other personal data never may, including the dancer and crew credits in video descriptions.
  - Artist photos are linked from the K-pop Wiki on Fandom (section 6.3), never downloaded, stored or committed.
  - Security must never depend on the code being hidden.
  - GitHub Actions workflows that use secrets run only on `schedule`/`workflow_dispatch` and `push` to `main`, never on `pull_request` from forks.
  - Keep a `SECURITY.md` with a contact for reporting vulnerabilities.

---

## 4. Non-Functional Requirements

- **NFR-1 Responsive:** mobile-first. Layouts must work at 360 px, 768 px and ≥1280 px. Tap targets are at least 44 px.
- **NFR-2 Performance:** first load on 4G under 3 s (excluding a Neon cold start). Use Server Components by default. Stream with `loading.tsx` skeletons. Lazy-load heavy client libraries.
- **NFR-3 Accessibility:** WCAG 2.1 AA contrast on the app theme. Full keyboard navigation. Status is never conveyed by colour alone.
- **NFR-4 Reliability:** third-party API failures never block saving data in the app. Background work is idempotent.
- **NFR-5 Cost:** stay within free tiers (Vercel Hobby, Neon Free).
- **NFR-6 Maintainability:** TypeScript strict mode. The Drizzle schema is the single source of truth. ESLint.
- **NFR-7 Environments:** the production Neon branch serves the live site. A branch called `development` serves local work (`.env`) and Vercel preview deployments, so testing never touches live data.
  - **Migrations:** every schema change is a SQL file in `drizzle/`, written by `npm run db:generate`, reviewed, applied to `development` with `npm run db:migrate`, and committed with the schema. Never edit a migration that has been merged, and never use `drizzle-kit push`.
  - **Production:** `vercel.json` builds with `scripts/vercel-build.sh`, which runs `db:migrate` before the build when `VERCEL_ENV` is `production`. Previews skip it. Pending migrations run in one transaction, so a failure rolls back and stops the build.
  - **Add first, remove later:** the old code runs on the new schema until the build finishes. Drop or rename a column only in a later release, once no live code uses it.
  - **Undoing:** rolling back a Vercel deployment doesn't undo a migration. Fix it with a new migration.
  - **Baseline:** `0000_baseline.sql` describes the tables that existed before migrations. It was recorded as applied on production by hand, not run there.
  - **Refreshing `development`:** run `npm run db:reset`, then `npm run db:seed`, then sync the videos. Resetting the branch from its parent in Neon would copy members' personal data into it.

---

## 5. UI / UX

### 5.1 Visual style
- **Channel theme:** the look comes from the crew's YouTube logo and banner (chosen design: `docs/ui/theme.html`, option A with E's layout). Palette: channel blue `#2D84C7`, periwinkle `#E5ECFF`, mustard `#E5B36A`, plus ink navy `#12395E` for text. The page background is `#2578BC`, a touch deeper than the channel blue so small white text passes AA (4.7:1); the channel blue itself is used for chart marks. Cards are periwinkle white with ink text.
- **Tokens** are in `src/app/globals.css`. The page tokens assume white text on blue; `.surface`, `.bg-card` and `[data-slot="card"]` switch the foreground, muted, border and ring tokens to their light-surface values, so shadcn classes read correctly on both. Mustard is for selected states, highlights and doodles, never for text on white.
- **Typography** via `next/font`: "Gaegu" (bold) for page headings and the RepresENT wordmark, "Nunito" for everything else.
- **Dropdowns** use `Select` in `src/components/ui/select.tsx` (Base UI), never a native `<select>`, whose open list ignores the app's fonts. The list is a light card in Nunito: periwinkle for the highlighted item, mustard and a check mark for the selected one.
- **Doodles** (`src/components/brand/doodle.tsx`): the hearts, sun rays and squiggle from the banner, in mustard, decorative and hidden from screen readers. Used sparingly (dashboard totals, sidebar foot, sign-in and profile cards). A crown with an ink outline marks admins on `/members`. Never placed over text.
- **Logo:** the channel avatar at `/public/logo.png` (circle, transparent corners), also the favicon.
- **UI options:** before a new page or a redesign is built, it gets a self-contained `docs/ui/<page>.html` showing five options (**A** to **E**), each viewable at phone and desktop width. The chosen option is marked with a "Chosen" badge and date, and the files stay in the repo for reference.

### 5.2 Routes (App Router)
```
app/page.tsx                     Landing page, public (6.7)
app/(portal)/layout.tsx          Portal nav, shared by the pages below
app/(portal)/dashboard/page.tsx  Channel dashboard, approved members (6.1)
app/(portal)/groups/page.tsx     Groups, approved members (6.3)
app/(portal)/profile/page.tsx    Profile, any signed-in account (6.4)
app/(portal)/members/page.tsx    Member management, admins only (6.5)
app/(portal)/calendar/page.tsx   Your busy and free time, approved members (6.6)
app/invite/[token]/page.tsx      Accept an invite, public (6.8)
app/api/auth/[...all]/route.ts   Better Auth endpoints (6.4)
app/api/cron/sync-videos/route.ts  Daily video sync, needs CRON_SECRET (6.1)
proxy.ts                         Cookie-only redirect of portal paths to / (SEC-1)
```

The landing page has no nav. Every portal page shares one nav (`src/components/layout/site-nav.tsx`, rendered by `app/(portal)/layout.tsx`); its logo links to `/dashboard`. On desktop it is a sticky blue sidebar with the logo, the wordmark and the links. On phones the logo and wordmark sit in a top bar, and the links move to a tab bar fixed to the bottom of the screen (padded for the home indicator). Each link has a line icon from `src/components/brand/nav-icons.tsx` and a text label, and the current page is marked by `aria-current`. Add a link (and an icon) there when a page is added. Links only some users may see go in the `memberLinks` slot (`src/components/layout/member-nav-links.tsx`), which the portal layout fills from the session behind `<Suspense>` so the rest of the bar stays in the static shell. It shows Dashboard, Groups and Calendar to approved members and Members to approved admins, before Profile. Pending accounts see only Profile.

---

## 6. Features

### 6.1 Channel dashboard

A page members open at `/dashboard` to check how the RepresENT YouTube channel is doing. Approved members only: `Dashboard` calls `requireUser()` before it reads the channel data. The figures are public on YouTube, but the page is for the crew.

**Layout:** option A in `docs/ui/home-v2.html`. One page, no tabs (v2.3 replaced the Overview, Videos and Year tabs of option C in `docs/ui/home.html`).

- **Channel card:** subscriber count as the headline figure, with total channel views, the number of covers and days since the last cover. These are lifetime figures and don't change with the period. Subscribers and channel views are channel-wide, because YouTube only reports them for the whole channel.
- **Period control:** a row of chips: Last 12 months (the default), every year with covers plus the current year (newest first), and All time. On phones the row scrolls sideways. The period is held in the browser, not the URL, so the default period is server-rendered and switching is instant.
- **Tiles:** covers, views on these covers, likes (with comments) and median views per cover, for the chosen period.
- **Chart:** covers per month for Last 12 months (the current month and the 11 before it) or a year (January to December), and covers per year for All time (every year from the first cover, empty years included). Has a table view.
- **Top 5** by views in the period.
- **Covers:** the period's covers as cards (thumbnail, title, date, length, views, likes), with search by title and sort by newest, oldest, most viewed or most liked. Shows 24, with a Show more button that adds 24 at a time. Each video links to YouTube.
- **Credits on a cover:** a row of initials with the number of people (option C in `docs/ui/credits.html`). It opens in place and lists Dancers with their character, then Backup. For admins each matched name links to that person on `/members`. Members get plain names, and the crew ids are left out of their page data.

Figures cover **official covers published in the period, with their lifetime counts**, not views earned during the period (the Data API has no per-period totals). The covers tile compares with:

- **Last 12 months:** the 12 calendar months before it.
- **A year:** the previous year, up to the same day of the year when viewing the current year, or the whole previous year for a past year. Hidden when the previous year has no covers.
- **All time:** no comparison. The hint shows the first cover date.

Everything is computed in the browser from the data the page already has, so the period control adds no API calls.

**My covers tab:** option C in `docs/ui/home-v3.html`. Approved accounts linked to a crew row (6.5) get a switch on the heading line (below it on phones) with two tabs: **RepresENT**, everything above, open by default, and **My covers**. Accounts with no crew row, such as the superadmin, see no switch. The tab is held in the browser like the period, and the RepresENT view stays mounted while hidden, so its period and search survive a switch. Left and right arrows move between the tabs.

- Four tiles, two across on phones and four from 768 px: covers all time, covers this calendar year (in `Asia/Singapore`), boy groups and girl groups.
- The group tiles count different groups, all time, with the number of covers underneath. They use the group each cover is linked to and its type (6.2), so solo and unit songs count towards that group. Genderless and co-ed groups have no tile: a line under the tiles gives their count when the viewer has covered one, such as `Plus 1 genderless group (1 cover).` Covers with no group, or whose group has no type, are left out.
- Then the official covers they danced in, newest first, grouped under each year with its count. Each row has the thumbnail, title, date, views and their character or Backup, and links to YouTube. The rows are the person panel's on `/members` (`src/components/common/credited-video-list.tsx`), shown in full rather than 12 at a time.
- With no covers yet it says so.
- `getChannelData()` finds the viewer's crew row by `user_id` and returns `mine`: their covers with only their own credits and the group's id and type, matched the same way as the cast lists below. Null with no crew row. Other dancers' names and crew ids aren't added for members.

The page shows when the data was last synced, in the viewer's local time. Admins also get a **Sync now** button there, and on the message shown before the first sync. It runs the daily sync below straight away, for example after fixing a description on YouTube. `syncNow()` (`src/server/youtube/actions.ts`) calls `requireAdmin()`. Press it once after releasing a change to what the sync stores, because a deploy doesn't sync.

**Official covers:** the channel also posts side cams, relay dances, fun runs, vlogs, busking clips and Shorts. The Data API can't filter uploads by type, so every upload is fetched and `isOfficialCover` in `src/lib/covers.ts` keeps a video when its title:

- contains `RepresENT`, or `COVER` in capitals (so Shorts hashtags like `#andteamdancecover` don't count), and
- contains none of the extra tags: `SIDE CAM`, `RELAY DANCE`, `REP-ENT+` (any spelling), `RE-TREAT`, `RepresENTERTAINMENT`, `BUSKING`, `FUN RUN`, `VLOG`.

A second official version of a song (for example a 14-dancer re-film) counts as its own cover in the period it came out. When the crew starts a new kind of extra, add its tag to the list. On 2026-11-16 this kept 91 of 134 uploads.

**Data source:** the dashboard reads two tables in Postgres (`src/db/schema/youtube.ts`) and never calls YouTube itself.

- `youtube_channel`: one row with the channel's title, handle, subscribers, views and the time of the last sync.
- `youtube_videos`: official covers only, each with the `group_id` it was matched to (6.2), or null. Thumbnails are stored as URLs. The cover rule also runs on read, so a new extra tag hides its videos at once and the next sync deletes them. Removing a tag, or fixing a title on YouTube, brings a video back at the next sync.
- `youtube_credits`: one row per dancer, role and video, with the name and Instagram handle as written in the description.

**Credits** (`src/lib/credits.ts`): descriptions are the only source, so a wrong credit is fixed on YouTube and picked up by the next sync.

- `#CHARACTER - Name (ig: @handle)` is the Character role. `Name (@handle) as #CHARACTER` works too. Inside brackets, a handle after `ig:`, `insta:` or `instagram:` counts without the @.
- `#CHARACTER - Name` with no handle counts when the name looks like a name and the video has other characters with handles. It then matches by name.
- `Role: Name (ig: @handle)` gives Videographer, Editor, Collats, Manager, Director, Choreographer or Lighting, including known misspellings. `Editor & Collats:` counts as both. Any other label with a handle is kept as written.
- Dancers listed with no character are Backup when the video has characters, and Dancer when it has none.
- Apart from that, a line with no handle counts only after a known role, as in `Managers: Name, Name`.
- **Only dancers are stored:** the Character, Dancer and Backup roles (`DANCER_ROLES`). Lines for other roles are still recognised, so they are skipped instead of read as dancers. The pages also filter by role when they read the table, in case it holds rows from an older sync.
- A credit belongs to whoever has its handle now, then to whoever had it before (`crew_handles`, section 6.5). With no handle, it goes by name, if exactly one person has that name. This is worked out on read, so a fix on `/members` applies at once.

On 2026-12-22 this read 683 dancer credits from 92 covers, and every cover had some. The other 44 uploads were extras.

**Daily sync** (`src/server/youtube/sync.ts`): Vercel Cron calls `GET /api/cron/sync-videos` at `0 22 * * *` UTC, set in `vercel.json`. On the Hobby plan it runs at some point in that hour, so 06:00 to 06:59 in Singapore. The route needs `Authorization: Bearer <CRON_SECRET>`, which Vercel sends, and refuses everyone when the variable is unset. It fetches from the YouTube Data API v3 (`src/server/youtube/api.ts`):

1. `channels.list?forHandle=` resolves the handle to the uploads playlist and returns subscribers and views (1 unit).
2. `playlistItems.list` pages through the uploads playlist, 50 per page (1 unit per page).
3. `videos.list` fetches snippet (with the description), duration and statistics in batches of 50 (1 unit per batch). Private and deleted uploads drop out here.

About 7 units per sync at 136 videos, against the free 10,000 units a day. Extras are then dropped, and the rest is saved in one transaction: the channel and covers are upserted, stored videos that are no longer on the channel or no longer count as covers are deleted, and the credits are replaced. A lock makes overlapping runs wait, so running it twice is safe. Cron runs only on the production deployment; on `development`, call the route by hand (README).

**Derived figures** (`src/lib/channel-stats.ts`) are measured from the request time, because the last sync can be a day old. Months and years are bucketed in `Asia/Singapore`.

The sync also links covers to groups and refreshes line-ups (6.2), and expires the cached groups. After Sync now, the dashboard names any cover with no group, and says so if the wiki couldn't be reached. The cron job logs the same, plus any groups added.

**Failure handling (NFR-4):** everything is fetched before the first write. If the env vars are missing, the handle matches no channel, the API fails or it returns no official covers, the route answers 500 and the last good copy stays. Vercel doesn't retry; the next day's run catches up. API errors are logged with status and reason only. Before the first sync, or if the database read fails, the page shows a short message in place of the data.

**Not yet covered:** subscriber and view history. The Data API only returns current totals, so growth charts need the daily sync to also save a dated snapshot, or the YouTube Analytics API with the channel owner's OAuth consent.

### 6.2 Groups (reference data)

Every K-pop group the crew has covered, with its current members. When a cover starts (a later feature), picking a group pre-fills the member allocation list with one slot per member, in line order. The groups page (6.3) lists them.

**Tables** (`src/db/schema/groups.ts`):

- `groups`: `id`, `slug` (unique), `name`, `type` (`boy`, `girl`, `coed` or `genderless`, or null when not known), `wiki_title` (the group's page on the K-pop Wiki, unique, filled in by the sync).
- `group_members`: `id`, `group_id` (cascade on delete), `name` (stage name), `position` (line order, from 1), `wiki_title`, `active` (false once they leave). Unique on (`group_id`, `name`) and (`group_id`, `position`).
- `youtube_videos.group_id`: the cover's group. Set to null if the group is deleted.

A **slug** is a short, fixed ID made from the name, using lowercase letters, numbers and hyphens only, so it's safe in a URL: `LE SSERAFIM` is `le-sserafim`, `&TEAM` is `and-team`. It doesn't change when a display name is corrected.

**Names and order are typed by hand** and the table is the master copy. `0006_add_covered_groups.sql` holds the starting list, less ENHYPEN, which `0007_remove_enhypen.sql` takes out because it had no cover. That leaves 31 groups. There is no edit screen yet, so a correction is a migration.

**Member name format:** as the crew writes characters in video descriptions, in capitals with no spaces or punctuation: `SCOUPS`, `THE8`, `JUNGKOOK`. Accents stay (`ROSÉ`). Surnames are left out where the descriptions leave them out (`CHAEWON`, not `KIMCHAEWON`). `memberName` in `src/lib/groups.ts` applies the format to members a sync adds, but it can't tell a surname from a stage name, so those may need a correction. Group names keep their own style (`aespa`).

**Scope:** groups only. A cover by a soloist, a unit or an alter ego counts as the full group (DAYOUNG is WJSN), and a survival show counts as the group it formed (GP999 is Kep1er). Disbanded groups keep their last line-up. Members on hiatus or in military service are still members.

**Type:** typed by hand like the names. The sync fills it in only when it's empty, from the wiki's Male groups, Female groups and Co-ed groups categories. The wiki has no category for genderless groups and lists XLOV as male, so a new genderless group needs a correction. A cover has the type of its group, solo and show covers included.

**Matching a cover** (`src/lib/groups.ts`): titles look like `[ONE TAKE] ARTIST - SONG | [RepresENT] DANCE COVER`. The sync looks in the artist part for a stored group's name, or a name in `OTHER_NAMES` (shows, soloists, units and short forms like ZB1), as whole words and ignoring case. The first one wins. If there is none, it searches the wiki for the artist, and as a last resort looks for a group in the song part (`GIRLS WILL BE GIRLS - ITZY`). A cover that matches nothing is stored with no group and reported. A new group needs no code change; a new soloist, unit or show needs a line in `OTHER_NAMES`.

**Line-ups** (`src/server/groups/sync.ts`): every video sync (6.1) reads each group's infobox from the [K-pop Wiki API](https://kpop.fandom.com/api.php) in `src/server/groups/wiki.ts`, and pairs its members with ours by wiki page, then by name (`JEEMIN` is the wiki's `Bang Jeemin`).

- In both: nothing changes.
- Only in ours: hidden (`active` false). They keep their name and place, and come back if the wiki lists them again.
- Only on the wiki: added at the end, with the wiki's spelling in the format above.
- A group that isn't stored: added with the wiki's names and order. The page must be a group's, with 2 or more members, and use the name in the title.

Syncs never rename, reorder or delete stored groups or members. If the wiki can't be read, the videos still sync and all groups and links stay as they were. If one page lists no members, that group is left alone. On 2026-12-23 all 92 covers matched, and every group had at least one.

### 6.3 Groups page

A casual page for browsing every group in the database (6.2) and getting an overview of its members. Approved members only: `getGroups()` calls `requireUser()` before the cached lookups. Members are shown in line order but never numbered, so nobody looks ranked.

**Layout:** option A in `docs/ui/groups-v2.html`. The earlier layout, option E in `docs/ui/groups.html`, is kept for reference.

- **Search:** one box that matches group names or stage names, ignoring case and accents (`rose` finds `ROSÉ`). For members it also ignores spaces and punctuation (`the 8` finds `THE8`). A group stays in the list when its name or any member matches, and the match is highlighted. Filtering runs in the browser.
- **Groups:** sorted by name, ignoring case, as a grid of cards: 1 column on phones, 2 from 640 px, 3 from 1024 px. Each card has the group's photo, its name, type and member count (`Boy group, 9 members`), and its members as round photos with stage names.
- **Group photos:** every card uses the same 4:3 frame so rows line up. Landscape photos fill it, trimmed slightly at the sides. Portrait photos (about half of them) show whole, centred over a blurred, enlarged copy of the same photo, so the sides take the photo's colours. The copy reuses the same file, so it costs no extra download.
- **Fallback:** when a group or member has no photo, or the photo fails to load, the tile shows the name's initial instead.
- **Credit:** a line under the grid links to the K-pop Wiki on Fandom.

**Data source:** `getGroups()` in `src/server/groups/queries.ts` merges two cached lookups:

- `loadGroups()`: one Drizzle relational query for groups with their active members ordered by `position`.
- `getGroupImages()` in `src/server/groups/images.ts`: photos from the [K-pop Wiki API](https://kpop.fandom.com/api.php) (MediaWiki `prop=pageimages`), whose editors keep each page's lead image on the newest concept photo. It uses the page titles the sync stored for each group and member (6.2), so before the first sync members show initials. It fetches resized thumbnails (960 px for groups, 480 px for members), 50 titles per request. Group photos keep their width and height so the page can tell portrait from landscape. Images load straight from Fandom with `unoptimized`, so they skip the Next image optimizer and need no `remotePatterns` entry.

**Caching:** each lookup has its own `"use cache"` scope, because an outer `cacheLife` overrides inner ones. Groups use `cacheTag("groups")` and `cacheLife("hours")`; photos use `cacheTag("group-images")` and `cacheLife("days")`. Errors in either use `cacheLife("minutes")`. The page streams after the session check, reading from these caches, and every video sync expires the groups, so line-up changes show at once and a new comeback photo within a day. A future action that edits groups should call `updateTag("groups")`.

**Failure handling (NFR-4):** if the groups query fails, the page renders a short message in place of the groups instead of an error page, and the error is logged with its message only. If the photo lookup fails, the page still renders with initials everywhere and logs one line. An empty table shows "No groups have been added yet."

### 6.4 Sign-in and roles

Every crew member signs in with Google, from the landing page (6.7). Every portal page needs a session: `/profile` takes any signed-in account, and `/dashboard`, `/groups`, `/calendar` (6.6) and `/members` (6.5) need an approved one.

**Roles:**

| Role | Who | Can do |
|---|---|---|
| `superadmin` | The app owner. One account, set by `db:seed` | Everything an admin can. Doesn't show on `/members`, and no admin can change their role. |
| `admin` | Crew leaders | Everything a member can, plus the crew list and invites (6.5). |
| `member` | Everyone else on the crew | Sign in, see their profile and the covers they danced in (6.1), connect their own calendar and set their work hours (6.6). |

**Joining:** by invite only. An admin enters a person's Google email on `/members` (6.5) and sends them the link it makes (6.8).

- `user.validateUserInfo` in `auth.ts` refuses to create an account unless the Google-verified email has a live invite. The sign-in returns to the page it started from with `?error=not_invited`, and nothing is stored.
- Every sign-in runs `acceptInvite()` (`src/server/members/invites.ts`) from the `session.create.before` hook. If the account's email has a live invite, it links the account to that crew row, clears the invite and sets the status to `approved`. Signing in from the landing page works as well as from the link.
- The email decides who can accept, never the link, so a forwarded link is no use to another account.
- `status` is the access switch. `pending` means no access: an account from before invites that was never approved, or one whose person was moved to Past credits. Pending accounts see their profile with "No access" and nothing else: `requireUser()` sends them there.

- `role` (`admin`, `member` or `superadmin`) and `status` (`pending` or `approved`) are columns on `user` (Postgres enums `user_role` and `user_status`). Better Auth knows them as `user.additionalFields` with `input: false`, so a client can't pick its own role or status at sign-up.
- `getCurrentUser()` reads both from the session's user row on every request (no cookie cache), so a status or role change takes effect on the next request.
- `requireSignedIn()` sends signed-out visitors to `/`. `requireUser()` does the same, and also sends pending accounts to `/profile`. `requireAdmin()` does both, and sends approved members who aren't an admin or the superadmin to `/profile`.
- `src/proxy.ts` runs before any portal path and redirects to `/` when there is no Better Auth session cookie (`getSessionCookie`). It never reads the database, so a stale cookie or a pending account gets past it to the checks above.
- The superadmin comes from `db:seed` (6.5), because the repo is public and real emails can't be committed (SEC-4).

**Setup** (`src/server/auth/auth.ts`): Better Auth with the Drizzle adapter, the Google provider (sign-in asks for `openid email profile` only; calendar access is asked for separately, see 6.6), `account.encryptOAuthTokens` (Google tokens are encrypted with `BETTER_AUTH_SECRET`; rows saved before it was turned on stay readable), `accountLinking.updateUserInfoOnLink` (so the superadmin's first sign-in swaps the placeholder name for their Google name and photo) and the `nextCookies()` plugin. Endpoints are mounted at `/api/auth/*`. Sign-in and sign-out run in the browser through the Better Auth React client (`src/features/auth/auth-client.ts`).

**Tables** (`src/db/schema/auth.ts`): Better Auth's core tables `user`, `session`, `account` and `verification`, with snake_case columns. The export names must stay as they are, because the adapter looks tables up by them.

**Sign-in:** the Log in with Google button on the landing page (6.7). Google returns to `/dashboard`, which sends pending accounts on to `/profile`. A failed sign-in returns to `/?error=...`, or to the invite page when it started there (both the client's `errorCallbackURL` and the server's `onAPIError.errorURL`).

**Page:** `/profile`, a centred card (option A in `docs/ui/login.html`). Signed-out visitors are sent to `/`.

- Signed in: the Google photo (or the name's initial), name, email, role and a Sign out button. Signing out goes to the landing page.
- Pending: the same card with "No access" in place of the role and a line saying to ask a crew admin for an invite.
- `/login` is a permanent redirect to `/` in `next.config.ts`, so old links still work.

The page reads the session at request time, so their content streams in behind `<Suspense>` with a skeleton (Cache Components).

### 6.5 Member management

Admins keep the crew list, invite people to the portal and decide who else is an admin.

**Seed:** `npm run db:seed` reads `SUPERADMIN_EMAIL` and creates that user with role `superadmin`, status `approved`, email verified and the placeholder name "Admin". If the email already exists it is made the approved superadmin. Any other superadmin becomes a normal admin, so changing the email leaves no hidden account with full access. Other users are left alone, so the seed stays safe to re-run. It fails with a clear message if the variable is unset. On that person's first Google sign-in Better Auth finds the row by email and links the Google account to it (Google emails are verified and the row is marked verified). After `db:reset` and `db:seed` the superadmin is the only user. Deploys don't run the seed: on production, run it by hand once the code that knows the role is live.

**Data:** `crew` (`src/db/schema/crew.ts`), one row per Instagram name credited on the channel, so someone who changed handles can have several. Columns: `name`, `instagram` (lowercase, no @, unique, null if they have none), `list` (`members` or `past`), `user_id` (the linked account, unique) and the invite: `invite_email` (unique), `invite_token` and `invite_expires_at`. One account links to one person. Deleting an account leaves its crew row, unlinked. `crew_handles` holds old and misspelled handles that also count as someone's, one person per handle. Someone's current handle always wins over a row there.

**Import:** `npm run crew:import -- <file>` loads the starting list from a JSON file kept outside the repo, because it holds real names, handles and emails (SEC-4). It prints the database and counts, refuses any database but `development` without `--production`, and runs in one transaction. A person's optional `email` links and approves an existing account, or is reserved until that account first signs in, with no link or expiry. Once the table has rows a second run changes nothing; `--merge` adds people whose handle (or name, if they have no handle) is missing. A handle in `crew_handles` isn't missing, so merged duplicates don't come back. Nobody's role changes.

**Prune:** `npm run crew:prune` lists the people in Past credits with no dancer credit, matched as above, and `-- --apply` removes them in one transaction. It never touches Members, or anyone linked or invited, and has the same `--production` guard as the import. Run it after a sync. Remove the same people from the import file, or a later `--merge` adds them back.

**Page:** `/members`, option E in `docs/ui/members-v2.html`. Admins and the superadmin only: `listCrew()` calls `requireAdmin()`, which sends signed-out visitors to `/` and everyone else to `/profile`. Admins reach it from a Members tab in the nav, before Profile, which only they see.

- Two tabs with counts. **Members** (open by default) is the crew. **Past credits** is people who danced on the channel but aren't in the crew; they can't use the portal or be invited until they're moved to Members.
- Search by name or Instagram. Each row shows the photo or initial, name, handle and a state: Not invited, Invited, Invite expired, Assigned (an email reserved by the import) or Linked. Linked people come first, then Invited and Assigned, then everyone else, by name within each group. Both tabs and search results use this order.
- Picking a row opens that person in a panel beside the list from 1024 px (the two share the width evenly, and 55 / 45 from 1280 px), or in a bottom sheet below that. It shows only what the state needs: the email field and Create invite link; the invite link with its end date and Copy link; New link once an invite has expired; or the Google email and the Member / Admin toggle. In Past credits it shows Move to members.
- Below that, the panel lists the videos the person danced in (based on option B in `docs/ui/credits.html`, without its role filter): official covers only, newest first, each with their character or Backup. Old handles show under the current one, as "Also @handle".
- `/members?person=<id>` opens that person on the right tab. The dashboard's credits link to it.
- **Unmatched credits**, closed by default at the top, lists dancer credits that match nobody. An admin picks who a handle belongs to. A credit with no handle has to be fixed in the description.
- Everything else is in a three-dot menu (`src/components/ui/action-menu.tsx`) beside the name: Edit details, New link, Cancel invite (Remove email for an assigned one), Unlink account, Merge into another person and Move to past credits, each only when it applies. Cancelling, unlinking, and moving someone who is linked or invited, ask first.
- The admin's own row says "(you)", with no role toggle and only Edit details in the menu.
- Admins have a mustard ring and a crown on their photo and a navy Admin badge by their name, in the list, the panel and the sheet. Past credits never shows it, because nobody there has access.
- **Add person** adds a name and optional Instagram to Members.
- Approved accounts with no crew row are listed at the top as "Not linked to anyone yet". The superadmin is left out of that list, and can't be put on the crew list.
- An action that fails shows its message with that person.

**Actions** (`src/server/members/actions.ts`, server actions). Each calls `requireAdmin()` and checks its input itself, because server actions can be called by direct POST. Each refreshes the page with `refresh()` on success. The input rules are in `src/lib/crew.ts`.

- `savePerson(id, input)`: adds (`id` null) or edits. Takes a handle with or without @, or a profile link. A handle already on either list is refused. Changing a handle keeps the old one in `crew_handles`.
- `assignHandle(handle, id)`: records an unmatched handle as that person's. Refuses a handle that is someone's current one.
- `mergePerson(id, intoId)`: for one person listed twice. Moves the handles, and so the credits, to `intoId` and deletes `id`. Refuses a person with an account or an invite. It can't be undone; add the person again with their handle to split them.
- `createInvite(id, email)`: makes a random link that lasts 14 days. An email already invited for someone else, or whose account is already linked, is refused with that person's name. An approved account with no crew row is linked at once, with no link to send.
- `renewInvite(id)`: a new link and expiry; the old link stops working. `cancelInvite(id)` clears the invite.
- `moveToPast(id)`: cancels any invite. If the person is linked, their account goes back to `pending` and is signed out everywhere, but stays linked. Refuses the caller's own row and the last admin.
- `moveToMembers(id)`: gives a linked account its access back.
- `unlinkAccount(id, userId)`: clears the link on either list. The account goes back to `pending` and the `member` role and is signed out everywhere, but isn't deleted, so its calendar settings survive. Getting back in takes a new invite. Refuses the caller's own account, the last admin, and a row whose linked account has changed since the page loaded.
- `setRole(id, role)`: changes an approved user's role to `admin` or `member`; any other role is refused. The superadmin's id gets the same "has changed" message as an unknown account. It refuses to change the caller's own role ("You can't change your own role. Ask another admin."), so an admin steps down only when another admin demotes them.
- Demoting, moving or unlinking an admin locks every admin and superadmin row (`select ... for update`) and refuses the last one: "The crew needs at least one admin. Make someone else an admin first." Locking means two admins removing each other at once can't leave none. The superadmin counts as an admin here.
- If the row changed since the page loaded, the action returns "This person has changed since the page loaded. Refresh and try again."
- Deleting a person is not supported yet.

### 6.6 Calendar

Each approved member sees when they're busy and free over the next 365 days. Busy time comes from the Google calendars they pick plus a weekly work schedule they set in the app. RepresENT never reads event titles or details, and nobody else, admins included, can see any of it.

**Connecting:** sign-in never asks for calendar access. On `/calendar`, a member who hasn't connected sees "See when you're free" and a Connect Google Calendar button. It calls Better Auth's `linkSocial` for the same Google account (`loginHint` is their email, and Better Auth refuses a different email) with:

- the scopes in `CALENDAR_SCOPES` (`src/lib/calendar.ts`): `https://www.googleapis.com/auth/calendar.calendarlist.readonly` ("See the list of Google calendars you're subscribed to") and `https://www.googleapis.com/auth/calendar.events.freebusy` ("See the availability on Google calendars you have access to"). `calendar.events.freebusy` is used rather than `calendar.freebusy`, which only covers the member's own calendars, so shared calendars can count too ([Calendar API scopes](https://developers.google.com/workspace/calendar/api/auth));
- `access_type=offline` and `prompt=consent`, so Google returns a refresh token and busy times keep loading after the first hour.

Google returns them to `/calendar`. Better Auth merges the scopes into the `account` row and keeps them on later sign-ins. If Google refuses or they cancel, they land on `/calendar?error=connect` and see "Didn't connect." If the button can't get Google's link within 15 seconds, it works again and says so, as on the landing page (6.7).

Members who connected before v2.14 hold only `calendar.events.readonly`. They see "Connect again to pick calendars" until they grant the new scopes. The old scope stays on their account until they remove it in Google; the app no longer uses it.

**Google consent screen:** calendar scopes need Google's review before an app can drop the "unverified app" warning. In Testing mode, refresh tokens expire after 7 days ([Google OAuth: refresh token expiration](https://developers.google.com/identity/protocols/oauth2#expiration)). So the consent screen is published to Production without verification: members see the unverified app warning once, when they connect, and the app is limited to 100 users ([Unverified apps](https://support.google.com/cloud/answer/7454865)), which is enough for the crew. Both scopes must be added to the consent screen in Google Cloud Console.

**Reading busy time** (`getCalendar()` in `src/server/calendar/queries.ts`, Google calls in `src/server/calendar/google.ts`): calls `requireUser()`, loads the member's settings, checks the Google account's stored scopes and gets a valid token with `auth.api.getAccessToken` (which refreshes it when needed). Then:

1. [calendarList.list](https://developers.google.com/workspace/calendar/api/v3/reference/calendarList/list) lists the member's calendars (hidden and deleted ones left out, up to 250), primary first.
2. The chosen calendars are the saved choice, minus any no longer in the list. Until the member saves a choice, only their primary calendar counts.
3. [freebusy.query](https://developers.google.com/workspace/calendar/api/v3/reference/freebusy/query) returns busy start and end times for the chosen calendars, from now to 365 days ahead (`CALENDAR_DAYS`). Google doesn't document how long a range one query accepts, so `queryBusy()` sends 13 queries in parallel, each covering up to 30 days. If any query fails, the page shows the `error` state, because a missing month would look free. Calendars Google won't answer for in any window are flagged in the picker ("Google didn't share its busy times").
4. Busy times from all calendars are merged into one set of Google blocks, and the work schedule is expanded into work blocks.

The Google state is one of:

- `connected`, with the calendar list, the chosen IDs and any unreadable ones;
- `not-connected`: no calendar scopes yet;
- `upgrade`: only the pre-v2.14 scope;
- `reconnect`: the token can't be refreshed, Google answers 401, or the member removed access (`insufficientPermissions`). The page shows "Reconnect your calendar";
- `error`: anything else. The page says Google didn't answer and asks them to refresh in a minute. Only the HTTP status and Google's reason are logged.

In every state the work blocks still show (NFR-4), so a member can use the page without connecting Google.

**Work schedule:** an "I'm working" switch plus up to 10 weekly blocks, each a set of weekdays with a start and end time (for example Mon to Fri, 9am to 6pm). A block whose end is at or before its start runs past midnight into the next day, for night shifts. The switch turns the schedule off without deleting it. Times are saved with the IANA time zone of the browser that saves them, so 9am stays the member's 9am wherever the page is viewed from. `expandWork()` in `src/lib/calendar.ts` turns the schedule into busy blocks for the 365 days, using `Intl` only and handling daylight saving changes.

**Saving** (`saveCalendarSettings()` in `src/server/calendar/actions.ts`): one Server Action saves the calendar choice and the work schedule together, in a transaction. It calls `requireUser()` and checks every value: calendar IDs must be in the member's own Google calendar list (at most 50, the free/busy limit), and work blocks must have at least one weekday, start and end minutes from 0 to 1439 that differ, and a valid time zone. When Google isn't connected, the stored calendar choice is left alone.

**Tables** (`src/db/schema/calendar.ts`), all removed with the user:

- `calendar_settings`: one row per member, with `work_enabled`, `time_zone` and `calendars_chosen`.
- `calendar_sources`: one row per chosen Google calendar ID. The primary calendar's ID is the member's email, so these are personal data.
- `work_blocks`: weekdays (`smallint[]`), start and end minute, and position.

Events and busy times are never stored, cached or logged: they're read from Google on every visit.

**Page:** `/calendar`, option A in `docs/ui/calendar-v2.html`, a month grid with a settings sheet. The heading reads "Your busy and free time, next 12 months".

- The grid opens on the current month, weeks starting on Monday. Prev and Next step through the months the 365 days cover (usually 13, the last one partial), and the month name between them is a dropdown that jumps to any of them. Days outside the 365 days are greyed out and can't be picked.
- Google time is solid blue and labelled "Busy"; work time is hatched and labelled "Work", so the two never differ by colour alone (NFR-3). A key under the grid names both.
- On phones each day shows up to three small marks. From the `lg` breakpoint each day shows its first two blocks, with the kind on one line and the time under it ("Until 2 am", "From 10 pm" or "All day" for blocks that run past the day's edges), and "+N more".
- Below `xl` the selected day sits under the grid; from `xl` it sits beside it. It lists the day's blocks with their times, then the free time between 9am and 10pm (`FREE_FROM_MINUTE` and `FREE_TO_MINUTE`) in gaps of half an hour or more ("Free 9 am to 10 pm." when nothing is on). Busy times outside those hours are still listed.
- A Calendars and work hours button opens the settings sheet (Base UI Dialog): a bottom sheet on phones and a side panel from `md`. It has the calendar checkboxes (with each calendar's Google colour, and "Your main calendar" or "Shared with you"), the work switch, the blocks (weekday toggles from Monday to Sunday and start and end time dropdowns in 15 minute steps; a saved time between steps stays in the list), Add another time, Remove and Save. When connected, a line above the checkboxes says events marked Free in Google don't count and that all-day events often start as Free, because the free/busy query leaves them out. Before connecting, the calendar part says to connect first.
- Days and times are in the viewer's own time zone. The server renders Singapore time and the browser swaps in its own zone on hydration, like the dashboard's times. Spaces in formatted times are normalised, because Node and browsers use different spaces before "am".
- A line under the page says only the member can see it, and when connected that RepresENT sees when they're busy but never what the event is, with a link to the member's Google account connections page to stop sharing. There is no Disconnect button yet: removing only the calendar scopes needs a token revocation call to Google.

Signed-out visitors are sent to `/` and pending accounts to `/profile` (`requireUser()`).

### 6.7 Landing page

The public page at `/`, for anyone who finds the crew. It shows no portal data.

**Layout:** option A in `docs/ui/landing.html`. One centred column on the channel blue, with no nav:

- The logo with the sun rays and a heart doodled around it (outside its box, clear of the text), the RepresENT wordmark in Gaegu with the squiggle under it, and "A K-pop dance cover crew. We learn it, film it and post it."
- Two buttons, stacked on phones and side by side from `md`: Log in with Google (mustard) and Watch on YouTube (outlined), which links to `https://www.youtube.com/@<YOUTUBE_CHANNEL_HANDLE>` and is hidden when the variable is unset.
- Signed out: "In the crew? Ask an admin for an invite link, then log in with Google." under the buttons. With any `?error=`: "Can't sign in. Sign-in didn't work. Try again." above them, or for `not_invited`, that the Google account hasn't been invited and to use the invited one or ask an admin.
- If the login button can't get Google's link within 15 seconds, it works again with "Couldn't open Google. Check your connection and try again." under it. Pressing Back from Google also makes it work again. Both Google buttons share `src/features/auth/use-google-redirect.ts`.
- Signed in (approved or pending): "Signed in as <name>", and Open the portal (a link to `/dashboard`) in place of the login button.
- A footer line: "RepresENT · K-pop dance covers · Crew portal for members only".

**Rendering:** everything but the buttons is in the static shell. The buttons read the session and `searchParams`, so they stream in behind `<Suspense>`, with the signed-out buttons as the fallback (`src/features/landing/components/landing.tsx`).

### 6.8 Invite page

The public page at `/invite/<token>`, where a person accepts an invite (6.4). A centred card with their name and handle, an Accept with Google button and a hint of which Google account to use. Anyone holding the link can open it, so the email is masked (`ch***@example.com`). It isn't indexed and sends no referrer.

- Signed in with a different, uninvited account: "That Google account isn't the one invited", with the hint again.
- Expired, replaced, cancelled, already used or unknown: "This link doesn't work", with a link to the home page.
- Accepting asks Google for the basic sign-in scopes only. Calendar access stays a separate step (6.6).
