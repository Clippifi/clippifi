@AGENTS.md

## Skill routing

When the user's request matches an available skill, invoke it via the Skill tool. Route only to skills in the session's available-skills list; answer directly for quick questions or small scoped edits.

Key routing rules:
- Building or changing an app screen → invoke /app-design first
- Product ideas/brainstorming → invoke /office-hours
- Strategy/scope → invoke /plan-ceo-review
- Architecture → invoke /plan-eng-review
- Design system/plan review → invoke /design-consultation or /plan-design-review
- Full review pipeline → invoke /autoplan
- Bugs/errors → fix directly: check the cause, add a failing test when it's unclear, fix the root cause, rerun
- QA/testing site behavior → no skill: use the site like a user would and report what happened. Fix only what was asked for, with a failing test first
- Code review/diff check → invoke /review
- Visual polish → no skill: open the page at desktop and phone width, fix what looks wrong, show before and after screenshots
- Commit, pull request, deploy → follow "Shipping" below
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
- Author a backlog-ready spec/issue → invoke /spec

## Checks

Before calling code finished, run `npm run typecheck`, `npm run lint` and `npm test`. GitHub runs the same three on every pull request.

## Shipping

- Branch from `origin/main`, then open a pull request. The founder reviews and presses Merge; never merge for them.
- Merging puts nothing live. Deploy to production only when they ask for it.

## Local database

Only one program may have `.data/pglite` open. Never start a second `npm run dev`, or run a script on that folder while one is running: it can corrupt the database. Check port 3000 first.

## Words (show it, don't explain it)

Applies to every screen, app and website. If the screen already shows it, don't write it: no lines under titles, no sentence beside a number, no text repeating a button or chip. Keep only what people need: rules, deadlines, money consequences, privacy, confirmations, errors. Full rule: `DESIGN.md` section 9. Before a new screen, also read the `/web-design` skill's `taste/GUIDE.md` and the reference screens in `private-docs/`.

## State (never lose what the person did)

Leaving a page, pressing Back or reloading must never throw away what someone was looking at or typing. Pick by kind:
- **What you're looking at** (tabs, filters, search, sort, range): the web address, with `nuqs` (`useQueryState`). Back, reload and shared links keep it.
- **Half-filled forms** (sign-in code step, bank details, submit a clip): `useTabState` from `src/hooks/use-tab-state.ts` (this tab). Clear it once the form is sent.
- **Things people expect to find again in a new tab** (a campaign draft, sample "saved" settings or actions): `useTabState(key, initial, "device")`.
- **Truly temporary** (an open menu, dialog, hover, loading): plain `useState`.
- Only the engine (E2) makes anything reach another device. Where a feature will need that, note it in a code comment and tell the founder, not on the screen.
