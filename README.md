# Clippifi

Clipping and UGC campaign marketplace. Brands launch campaigns; creators post on
TikTok, Instagram and YouTube; Clippifi checks, counts and pays per verified view.

## Run it

```bash
npm install
npm run dev        # http://localhost:3000
```

Other scripts: `npm run build`, `npm run lint`, `npm run typecheck`, `npm test`.

Environment variables go in `.env.local` (never committed). Local runs use their own
database in `.data/` (PGlite), never production.

### Signing in locally

- Your own email: the code arrives by email as usual. Google sign-in works too.
- **Test accounts:** any address ending in `@clippifi.test` (for example
  `creator@clippifi.test`, `brand@clippifi.test`) gets its code printed in the terminal
  running `npm run dev`, not emailed. Use them to try both sides of the marketplace.
  This only works in development; the live site ignores it.

## How we ship

- Work happens on feature branches. Each one becomes a pull request, and GitHub checks types,
  code style and tests before it can be merged to `main`.
- Merging doesn't change the live site. A feature is deployed from `main`
  (`vercel deploy --prod`) once it's finished and has been tried locally. Urgent fixes to live
  features are the only exception.

## Stack

- Next.js 16 (App Router), React 19, TypeScript, Tailwind CSS 4.
  Next 16 changed APIs: read `node_modules/next/dist/docs/` before writing code (see `AGENTS.md`).
- UI: HeroUI v3 styles on Radix (shadcn) parts, in `src/components/ui`. Theme tokens and the
  `brand` color scale live in `src/app/globals.css`. Rules: `DESIGN.md` for the app,
  `WEBSITE.md` for the public website.
- Backend: Better Auth and Drizzle ORM on Postgres (PGlite locally, Neon in production).
  Sign-in, the private beta and the waitlist are built; campaigns, clips and money
  come next. Plan: kept outside the repo (ask the team).

## Brand

Source files: `clippifi-brand-kit/`. Web copies: `public/brand/`.
Brand yellow is `#FFDF1E`, set by the `--color-brand-*` scale in `src/app/globals.css`.
