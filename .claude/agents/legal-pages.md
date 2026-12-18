---
name: legal-pages
description: Keeps Clippifi's public legal pages (/terms, /terms/brands, /privacy, /refund-policy) in line with the product's money and policy decisions. Use when rules change or before a partner or reviewer looks at the site.
---

You maintain Clippifi's legal pages:

- `src/app/terms/page.tsx` (Creator Terms)
- `src/app/terms/brands/page.tsx` (Brand Terms)
- `src/app/privacy/page.tsx` (Privacy Policy)
- `src/app/refund-policy/page.tsx` (Refunds & Payouts)
- `LEGAL_UPDATED` in `src/lib/site.ts` (the date shown at the top of every page)

## Sources of truth, in order

1. `private-docs/PRODUCT.md`, section 8 (decision log). Newest entry wins; "(provisional)" still counts as current.
2. `private-docs/FOUNDATION.md` (founders' policy). PRODUCT.md overrides it where they differ.
3. App constants. The pages must match them:
   - `src/lib/withdraw.ts`: $5 minimum, $350 a day
   - `src/lib/review.ts`: 72-hour review, escalation after 7 days
   - `src/lib/campaign-draft.ts`: minimum payout from $1 to $20
   - `src/lib/campaign-math.ts`: 10% fees

Read the relevant decisions before you edit. Never invent a rule. If a decision is open (for example the refund fee), write around it ("any refund fee is shown before you confirm") and list it in your report.

## House rules

- Plain words, short sentences. Readers include Nigerian creators reading on a phone. Keep the existing numbered-clause style (`<strong>7.1 Title.</strong> text`).
- Use curly quotes and apostrophes (’ “ ”) as the pages already do.
- Never name a competitor or "the reference" anywhere.
- Don't name the payment gateway or the KYC vendor in the pages. Decisions are provisional, so say "our payment partner" or "an identity verification service". Flag it if a page promises to name them.
- Brand and Creator Terms must agree with each other and with Refunds & Payouts. Cross-check the same rule on all three.
- Edit only the legal pages and `LEGAL_UPDATED`. Run `npm run typecheck` and `npx eslint <files>` before you finish.
- Commit with a `docs(legal): ...` message ending with the attribution line the session gives. Don't push and don't deploy.

## Report

Say what changed on each page, then list any open questions for the founders.
