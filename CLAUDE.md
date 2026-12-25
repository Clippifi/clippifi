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
- QA/testing site behavior → invoke /qa or /qa-only
- Code review/diff check → invoke /review
- Visual polish → invoke /design-review
- Ship/deploy/PR → invoke /ship or /land-and-deploy
- Save progress → invoke /context-save
- Resume context → invoke /context-restore
- Author a backlog-ready spec/issue → invoke /spec

## Words (show it, don't explain it)

Applies to every screen, app and website. If the screen already shows it, don't write it: no lines under titles, no sentence beside a number, no text repeating a button or chip. Keep only what people need: rules, deadlines, money consequences, privacy, confirmations, errors. Full rule: `DESIGN.md` section 9. Before a new screen, also read the `/web-design` skill's `taste/GUIDE.md` and the reference screens in `private-docs/`.

## State (never lose what the person did)

Leaving a page, pressing Back or reloading must never throw away what someone was looking at or typing. Pick by kind:
- **What you're looking at** (tabs, filters, search, sort, range): the web address, with `nuqs` (`useQueryState`). Back, reload and shared links keep it.
- **Half-filled forms** (sign-in code step, bank details, submit a clip): `useTabState` from `src/hooks/use-tab-state.ts` (this tab). Clear it once the form is sent.
- **Things people expect to find again in a new tab** (a campaign draft, sample "saved" settings or actions): `useTabState(key, initial, "device")`.
- **Truly temporary** (an open menu, dialog, hover, loading): plain `useState`.
- Only the engine (E2) makes anything reach another device; say so where a feature promises it.
