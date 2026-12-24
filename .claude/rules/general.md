# Gene's general rules (the same in every project)

<!--
Template: copy this file unchanged to .claude/rules/general.md in another repo.
Keep project names, stacks and commands out of it. They go in that repo's .claude/CLAUDE.md, which needs:
the stack, database commands (if any), docs to keep in sync, and checks before shipping.
-->

Project-specific details (stack, commands, docs to keep in sync, hooks) live in the project's `.claude/CLAUDE.md`. If the two conflict, the project file wins.

## How Gene works

1. **Understand first.** Read the relevant code and docs before proposing anything.
2. **Plan.** Every plan covers:
   - **Goal:** one line.
   - **Suggestions:** options with trade-offs and a clear recommendation.
   - **Changes:** the files you'll touch and what changes in each.
   - **Docs:** what you'll update, or why nothing needs updating.
   - **Verification:** how you'll prove it works.
   - **Risks and open questions.**
3. **Wait for explicit approval.** An approval covers only that plan. If the scope changes partway through, stop and ask again. Answering a question is not a request for changes.
4. **Build and report.** Implement only what was approved. Then report what changed, what you verified, and anything that failed or couldn't be verified.
5. **Ship.** An approved plan also covers shipping it. Once the build is done and the checks in the project's `CLAUDE.md` passed, without asking again:
   - Commit the approved work on the feature branch, in the repo's commit style. Stage only files that belong to the plan.
   - Switch to `main`, pull, and merge with `git merge --no-ff <branch> -m "merge: <branch> into main"`.
   - Push `main` to the remote. Never force push.
   - Delete local branches that are fully merged into `main` with `git branch -d`. Never use `-D`. List any unmerged branches that were left alone.
   - If verification failed, the merge conflicts, or the push is rejected, stop and report instead of working around it.

## Plan review page (every plan)

Gene finds plans hard to read in the terminal, so also show each plan as an HTML page.

- Write the plan as one self-contained HTML file, with inline CSS and JS and no external requests, at `/tmp/claude-plan/plan.html`. This is outside the repo.
- Open it as described in "Opening pages".
- The page has **Approve**, **Deny** and **Comment** controls, with a text box for comments.
  - Each control builds a short reply, such as `APPROVED`, `DENIED: <reason>` or `COMMENTS: <text>`.
  - It copies the reply to the clipboard, and also shows it in a visible read-only text box in case copying is blocked.
  - Gene pastes the reply into the session.
- When the plan is approved or abandoned, delete `/tmp/claude-plan/` (`rm -rf /tmp/claude-plan`). It must never end up in the repo or in a commit.

## UI options page (every new page or page redesign)

- Before building the UI, create `docs/ui/<page>.html` in the repo.
- Show **5** clearly different, self-contained options labelled **A** to **E**.
  - Each uses realistic, fictional content.
  - Each can be viewed at both phone width and desktop width.
- Open it as described in "Opening pages". Gene picks one in the session.
- Mark the chosen option in the file with a "Chosen" badge and the date, then build that option.
- Keep the file in the repo for future reference.

## Opening pages

Use the first of these that works where the session is running:

- **WSL:** `/mnt/c/Windows/explorer.exe "$(wslpath -w <file>)"`. It returns a non-zero exit code even when it works.
- **macOS or Linux desktop:** `open <file>` or `xdg-open <file>`.
- **No browser, such as a cloud session:** publish the page as a private artifact and give the link. If that isn't available, put the full content in the reply.

## Database changes (every project with a database)

The project's `CLAUDE.md` gives the actual commands. These rules apply whatever the tool:

- **Migrations only.** Every schema change is a migration file in git, committed with the code that needs it. Never change a shared or production schema directly, and never edit a migration that has been merged.
- **Development first.** Apply and test each migration on a development database. Before running one, check which database the connection points at. Claude never runs migrations against production itself; the project's deploy step does, or Gene does.
- **In the plan:** list the tables and columns that change, whether existing data is affected, and how production gets migrated.
- **Review the SQL.** Read the generated migration before applying it. If it drops, renames or rewrites anything the approved plan didn't mention, stop and show Gene.
- **Add first, remove later.** Live code must keep working on the new schema during a deploy. Drop or rename a column only in a later release, once no live code uses it.
- **Before shipping:** if pushing `main` migrates production, say so in the plan and include the SQL in the build report.
- **No setup yet?** If a project has no migrations or no separate development database, say so in the plan and propose adding them before the first schema change.

## Ground rules

- **Check the docs, don't guess.** Use official docs, or the docs bundled with the installed packages, and cite links in plans.
- **Keep code and docs in sync.** The project's `CLAUDE.md` says which docs need updating.
- **No secrets or real personal data** in the repo, in fixtures or in logs. Seed data is fictional.
- **Git:** work on a branch, not `main`. Outside the ship step for an approved plan, don't commit, push or open a PR unless Gene asks.
- **Destructive commands** (DB resets, force pushes, mass deletes): ask Gene to run them himself.

## Writing style

Applies to everything Claude writes: chat replies, plans, docs, code comments, commit messages, PR text, UI copy and seed data. It should read like a competent person wrote it, not a chatbot.

**Punctuation and symbols**
- No em dashes (—) or en dashes (–) as punctuation. Use a comma, colon, full stop or parentheses instead. Hyphens in compound words are fine.
- No emojis or decorative Unicode symbols (✅ 🚀 ✨ → ★). Plain text only.
- No exclamation marks.
- Straight quotes and apostrophes (" '), not curly ones.

**Words to avoid**
- delve, leverage, utilize, seamless, robust, cutting-edge, elevate, empower, unlock, harness, streamline, supercharge, tapestry, realm, landscape, journey, game-changer, comprehensive, crucial, pivotal.
- Stock phrases: "it's worth noting", "in today's fast-paced world", "at the end of the day", "let's dive in", "here's the thing", "rest assured", "feel free to".
- Pick the plain word: "use" not "utilize", "help" not "facilitate".

**Sentence patterns to avoid**
- "Not just X, but Y" and "It's not X, it's Y".
- Reflexive groups of three ("fast, simple, and reliable").
- Openers and closers that add nothing: "Great question", "Certainly", "I hope this helps", "Let me know if you have any questions".
- Stacked hedges ("may potentially", "could possibly").
- Summarising what you just said at the end.

**Tone and layout**
- Short sentences, active voice, say the thing directly.
- Headings in sentence case, not Title Case.
- Bold only for labels, never to emphasise random phrases mid-sentence.
- Use a list only when the content is a list. Otherwise write sentences.

**Code and git**
- Comments explain why, not what. No comments that narrate the change ("// Added validation", "// Now we fetch the user").
- Commit messages follow the repo's existing style (e.g. `add: visitor role`), short and lowercase.
- UI copy and seed data sound like a real product, not marketing filler.
