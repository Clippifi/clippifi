# TODOS

## Campaigns

### Content approval (review drafts before posting)

**What:** A campaign setting where creators send their video for the brand to check before it goes live; the brand approves or asks for changes, then the creator posts and submits the link.
**Why:** Requested 2026-12-03 (reference 70). Mostly for UGC: brands want to see the take before it's public.
**Context:** Needs a creator-side "send draft" flow and a brand-side draft review, not just a wizard switch, so it's its own feature. Already in the feature backlog for D4 design.
**Effort:** M (human) / M (CC) · **Priority:** P2 · **Depends on:** file storage (E2) for draft videos.

### Creator type and ideal-creator description

**What:** Let brands tick the creators they want (Clipper, UGC, Editor, Influencer) and describe their ideal creator (reference 47).
**Why:** Better matching on Discover. The user wasn't sure it's needed yet (2026-12-03).
**Effort:** S (human) / S (CC) · **Priority:** P3 · **Depends on:** creator profiles saying what kind of creator they are.

### Brand Analytics page

**What:** A brand Analytics page (one campaign or all): views over time (Views/Spend, daily/total), cost per 1,000 views with our fee, free views, runway, top clips and creators.
**Why:** The D4.4 design review (2026-12-03) made the campaign page the campaign itself (like the reference), so analytics needs its own home; Home stays a summary.
**Pros:** One place for numbers; the campaign page stays calm. **Cons:** One more page to build.
**Context:** First decision parked from review: Paid out + Owed + Waiting + Left = budget; Spent = Paid + Owed; our fee shown separately. Reuse brand Home's stat cards, InfoTip, TrendChart (private-docs/docs/designs/brand-campaign-page.md, "Parked").
**Effort:** M (human) / S (CC) · **Priority:** P2 · **Depends on:** D4.4 campaign page, D4.6 Billing.

### Per-post campaign type

**What:** Add a "per post" campaign type that pays a fixed amount for each approved post (optional minimum views), alongside CPM.

**Why:** It's the model the old Clippifi app used (flat ₦5,000 per clip), it's simple for brands to understand, and nobody can ever be owed money under it.

**Context:** Deferred by /autoplan CEO review (2026-11-12, X7) because the approved v1 premise keeps scope to the CPM money loop. Store per-post terms as `amountCents` + `minViews` and pay after approval, subject to the same hold and fraud review. It reuses the v1 ledger: each approved post reserves a known amount from escrow; submissions close when the budget can't cover another post. Start from `src/server/ledger` (accrue) and the campaign wizard.

**Effort:** M (human) / S (CC)
**Priority:** P2
**Depends on:** v1 CPM money loop shipped.

### Public share link for the brand report

**What:** Let a brand share a read-only campaign report link with people who have no account.

**Why:** Marketing managers report upward; a link is easier than a CSV.

**Context:** Deferred in the design doc and again by /autoplan CEO review (X8). Needs an unguessable, revocable token and a decision on which fields are public. Shape: "Anyone with this link can view a live, read-only report".

**Effort:** S (human) / S (CC)
**Priority:** P3
**Depends on:** v1 brand report page.

## Onboarding

### Guided "first dollar" path for new clippers

**What:** A step-by-step onboarding path that takes a new clipper from sign-up to their first payout (link TikTok, pick a campaign, post within 30 minutes, submit, reach the minimum).

**Why:** New clippers drop off before their first earning; a dedicated guided page fixes this.

**Context:** Deferred by /autoplan CEO review (X9) as outside the minimum v1 scope. The X6 earnings explainer on the campaign page covers the essentials for launch.

**Effort:** M (human) / S (CC)
**Priority:** P3
**Depends on:** v1 clipper flow.

## Reliability

### Load test the money loop at 10x before campaign 5

**What:** A load test with 1,000 active submissions across 10 campaigns, running track-views, accrual, settlement and withdrawals concurrently.

**Why:** v1 is sized for one campaign and ~100 clippers. Hot ledger rows and job batching were redesigned on paper (eng review H2/H3), but nothing has measured them.

**Context:** From /autoplan eng review (2026-11-12, task E6). Use the fake PaymentProvider and ViewSource plus `pnpm jobs:run --now`. Watch for lock_timeout retries, lease overruns and settle-rounds latency. Start from `src/server/ledger` and `src/jobs`.

**Effort:** M (human) / S (CC)
**Priority:** P2
**Depends on:** v1 money loop shipped.

## Admin

### Upgrade Resend before inviting in bulk (from /autoplan Eng)

**What:** We're on the Resend free plan (100 emails a day, all email combined). Until we upgrade, invites are capped at 30 a day (`INVITE_DAILY_CAP=30`). Upgrade to a paid plan before inviting more than about 30 people a day, then raise the cap.
**Why:** Invite emails and sign-in codes share one limit. Every invitee also needs a sign-in code, so 30 invites leave room for their codes plus everyone else's. A higher cap could use up the day's emails, and then nobody, founders included, could sign in until the next day.
**Context:** Admin plan private-docs/docs/designs/admin.md §6b (email quota guard).
**Effort:** S (human) · **Priority:** P1 · **Depends on:** nothing; do before the first "Invite next N".

### Daily email digest of new waitlist sign-ups (from /autoplan CEO, X3)

**What:** One email a day to admins listing new waitlist sign-ups (creators/brands, count, names).
**Why:** The co-founder follows sign-ups without opening the admin page.
**Context:** Deferred because it needs a scheduler (Vercel cron). Admin plan: private-docs/docs/designs/admin.md §5 (A1).
**Effort:** M (human) / S (CC) · **Priority:** P3 · **Depends on:** admin waitlist page.

### Bulk row selection on the admin waitlist (from /autoplan CEO voice)

**What:** Tick boxes to pick waitlist rows and invite them together.
**Why:** Hand-picked batches; "Invite next N" covers oldest-first batches already.
**Effort:** S / S · **Priority:** P3 · **Depends on:** admin waitlist page.

### Waitlist source tracking (from /autoplan CEO, X4)

**What:** Record where each waitlist sign-up came from (link, campaign, referrer) and show it on the admin waitlist.
**Why:** Know which channels bring creators and brands before launch.
**Context:** Touches the public waitlist form and the `waitlist` schema; outside the first admin slice.
**Effort:** M / S · **Priority:** P3 · **Depends on:** admin waitlist page.

### Step-up confirmation for admin money actions (from /autoplan CEO, X5)

**What:** Admins sign in with a second factor (passkey), and re-enter a code before money actions (refunds, reversals, payout retries). Release gate for engine E5.
**Why:** A stolen admin session can't move money.
**Context:** No admin money actions exist until engine E5. Admin plan §3, §6.
**Effort:** M / S · **Priority:** P2 · **Depends on:** engine E5.

## Design

### "Finish setting up" checklist on creator Home

**What:** A card on creator Home with the steps to a first payout (create account, connect TikTok, join a campaign, submit a first clip): done steps ticked, only the next one with a button, gone once all are done.
**Why:** Built and removed on 2026-12-15: only the TikTok step read real data; the others used sample data. Bring it back once joins and clips come from the engine (E2/E3), so every step is true.
**Context:** The removed component is in git history (commit 0fd707c, `src/components/app/setup-checklist.tsx`). The Connect TikTok banner stands in until then.
**Effort:** S · **Priority:** P2 · **Depends on:** real joins and clips (engine).

### Creator side refresh (after brand Analytics is finished)

**What:** Bring the creator side up to the new brand look. Plan and build it once the brand Analytics plan is done.
1. **Narrower page:** creator pages sit in a centred column of about 64rem, not the 1400px brand width.
2. **Same icon style everywhere:** big faded background icon plus the soft corner glow, as on brand Analytics. No icons in coloured circles. Tiles stay label + number only.
3. **Home:** greeting; a "Finish setting up" checklist (account, connect socials, join a campaign, submit a first clip) that goes away once everything is done; Lifetime earned with Withdraw; tiles for Balance, Views, Campaigns and Clips; then the campaigns you've joined.
4. **Earnings:** Lifetime earned with Withdraw; tiles for Today, This week, This month and Balance; the shared date picker; a timeline of Waiting → On the way → Paid, each with a count and a total, folding open, with a short empty state.
5. **Billing / payouts:** the same pass on brand Billing and on the creator's payout screens (Earnings and payout account).
6. **Creator Analytics:** a new page made from the brand Analytics parts (stat cards, chart, 5-row lists) for the creator's own clips.
7. **Other creator screens:** Campaigns, Clips, Submit, Connections and Settings each get checked against the new style.
**Why:** The user asked for it on 2026-12-15. The brand side has the new look and the creator side doesn't yet.
**Context:** Reference screens and notes: private-docs/docs/designs/creator-refresh.md.
**Effort:** L (human) / M (CC) · **Priority:** P1, next after brand Analytics · **Depends on:** brand Analytics steps 2–4 and the All clips / All creators pages.

### Tap targets: 44px on phones (2026-12-09, polish)

**What:** Buttons are 40px tall (DESIGN.md default), under the 44px tap guideline; found by /design-review on the Withdraw popup. Decide app-wide whether `default` becomes 44px under 768px.
**Why:** Easier taps on small phones; changes every screen at once, so it's a design-system choice, not a per-page fix.
**Effort:** S · **Priority:** P3

### Small copy fixes found by /qa (2026-12-08, low)

**What:** (1) An unfinished draft's page leaves Brief, Tags and Materials blank but shows "—" for Rules; use "—" for all empty rows. (2) Finish ending says "Decide 4 clips first" while Pending shows 5 (one is under the minimum, so it doesn't need a decision); name which clips, or say "4 clips past the minimum".
**Repro:** (1) New campaign → type a title → ← Campaigns → open the draft. (2) Season 4 → ⋯ → End campaign → Finish ending.
**Effort:** S · **Priority:** P3

### "Ask Clippifi to step in" on clips a brand hasn't decided in 7 days

**What:** In My clips, a clip waiting 7+ days for the brand gets an "Ask Clippifi to step in" button (FOUNDATION §5 escalation). Shown only when it applies; no upfront text.
**Why:** The rule was cut from the submit screen (2026-12-04, fewer words); creators still need it at the moment it matters.
**Effort:** S · **Priority:** P2 · **Depends on:** engine review timers (E2+).

### Notifications (its own feature)

**What:** A real notifications feature (in-app list + email/push) to replace the page banners removed on 2026-12-04. Must cover: creator money stuck on a clip (clip not found, reconnect TikTok), clips to fix, brand clips to review (72h, overdue), campaign paused/ended/out of budget, refunds.
**Why:** Banners read as cheap and were removed; today the only signs are inline (Earnings "needs a fix" link, To fix filter count, status chips), which a creator who doesn't open the app won't see.
**Effort:** M · **Priority:** P1 (before launch) · **Depends on:** engine events (E2+).

### Update legal pages to the new refund rule

**What:** Rewrite Refunds & Payouts 2.2 and 2.5 and Brand Terms 10.1 to match FOUNDATION §7 (2026-12-03): the brand decides waiting clips past their view minimum before a refund; clips under the minimum are rejected automatically; our 10% fee is kept; refund fee not decided.
**Why:** The live pages still promise the old rule (Clippifi reviews pending clips; fee on unused budget implied refundable).
**Effort:** S · **Priority:** P1 (before any real refund) · **Depends on:** user's OK on the wording.

### Loading skeletons across the app

**What:** A dedicated pass adding loading skeletons to every screen: shapes that match the real content's size and layout exactly, so nothing jumps when data arrives.
**Why:** User, 2026-12-03: the brand Home chart placeholder was far taller than the chart and shrank on load. Fixed there; the rest of the app needs the same care.
**Context:** Do it once real data loads from the engine (load times become real). Rule: a skeleton is the same box as what replaces it; measure loading vs loaded heights in the browser check.
**Effort:** M (human) / S (CC) · **Priority:** P2 · **Depends on:** E2 data on the main screens.

### Bigger tap areas for tab controls on phones

**What:** Raise segmented tabs (My clips filters, Earnings tabs, calculator platform tabs) to at least 36px with a 44px tap area on phones, and enlarge the 32px back and copy-link pills on the campaign page.

**Why:** Found by /design-review 2026-11-24 (FINDING-008). They pass the 24px WCAG AA minimum but sit below the 44px thumb size DESIGN.md asks for.

**Effort:** S (human) / S (CC)
**Priority:** P3

### Keyboard shortcuts on the brand Review page

**What:** On desktop, A approves and R rejects the focused clip card on `/b/review`, with J/K to move between cards and a "?" list of shortcuts.

**Why:** Brands with long queues decide faster without the mouse, the way triage inboxes work.

**Pros:** Faster reviews for power users; it builds on the focus rules already planned (focus moves to the next card after a decision).
**Cons:** Few early brands will have queues long enough to need it; shortcuts must never fire while typing a reject note.

**Context:** Deferred by /plan-design-review 2026-11-26 (D14) on the Review page plan (private-docs/docs/designs/review-inbox.md, section 7). Build it when a beta brand regularly has 20+ clips waiting or asks for it.

**Effort:** S (human) / S (CC)
**Priority:** P3
**Depends on:** the Review page (D4.5) shipped.

### Design review leftovers (2026-12-01)

Found by /design-review on feat/money-loop; none block the beta.
- **Sample dates read as past** (medium, content): sample data is pinned to 17 Nov, so Earnings says "Next Sun 22 Nov" and "Counting · Sun 22 Nov" after that date. Fine while the "Sample data" chip shows; gone when real data lands (E2).
- **Billing, Fund and the brand campaign page are 404s** (medium, navigation): the brand sidebar links to Billing and the rows link to pages not built yet (D4.3, D4.4, D4.6). Build them or mark the links "Soon" before brands use brand mode.
- **My clips filter tabs cut off on phones** (polish): "In review 2" is half hidden at 375px with no hint that the row scrolls. Add an edge fade like the brand Campaigns filter.
- **Tall submission cards on desktop** (polish): each card is about 450px because the 9:16 clip sets the height, so 5 clips is a long scroll. Revisit with real queues (with the keyboard shortcuts item).

## Before real money (engine E2)

Found by /review on feat/money-loop (2026-12-01). The brand side runs on sample data today; each of these matters the day the engine saves decisions and moves money.

### Block by a creator ID that never changes

**What:** Blocks, the block's impact and the Undo-window cleanup key on the creator's TikTok @handle (`review-view.tsx`). Give each submission a stable `creatorId` and key blocks on it; show the handle only.
**Why:** Handles change and get reused. A renamed creator would slip past a block, and a stranger who later takes the handle would be blocked and lose unsettled money.
**Effort:** S (human) / S (CC) · **Priority:** P1 · **Depends on:** E2 submissions table.

### Decisions that can't overwrite each other

**What:** `saveDecision(ids, decision)` sends no "from" state or version and treats every failure as a connection problem with Try again. Send the status the brand saw (`from: "pending"`), return a result per clip, and show a conflict ("already decided elsewhere") differently from a network error.
**Why:** Two open tabs or a block from elsewhere can race a brand's click; without a check the last write wins and money moves twice or wrongly.
**Effort:** M (human) / S (CC) · **Priority:** P1 · **Depends on:** E2.

### Save decisions when a phone closes the tab

**What:** Decisions inside their 10-second Undo window are saved on `pagehide` or unmount with a normal request. Also save on `visibilitychange` to hidden, with `keepalive` (or `sendBeacon`).
**Why:** Phones often kill background tabs without `pagehide`, and unload cancels normal requests: the approval is lost silently.
**Effort:** S (human) / S (CC) · **Priority:** P1 · **Depends on:** E2.

### Check the person is the brand

**What:** `/b` only requires a signed-in user (`AppShell` → `requireSession`). Add a brand role and check campaign ownership on every brand page and decision.
**Why:** Any approved account can open brand mode today; harmless on sample data, a data leak and fraud path with real data.
**Effort:** M (human) / S (CC) · **Priority:** P1 · **Depends on:** E2 accounts and brands tables.

### Record Brand Terms acceptance before funding

**What:** The sign-in line names the Creator and Brand Terms together, with no record of which was accepted. Record Brand Terms acceptance (version and time) when an account first enters brand mode, or at Fund at the latest, and block funding until it exists.
**Why:** Brands move money under the Brand Terms; we need proof they agreed.
**Effort:** S (human) / S (CC) · **Priority:** P1 before brands can fund · **Depends on:** D4.3 Fund.

### File uploads in the campaign wizard

**What:** Upload rows for videos (MP4, MOV, up to 200 MB), images (PNG, JPG, up to 25 MB) and brand assets (PDF, ZIP, AI, PSD, up to 100 MB), next to the link lists, and the thumbnail stored as a file instead of on the device.
**Why:** Brands often have files, not links (user, 2026-12-03). Waits for storage so files don't vanish on reload.
**Context:** Same look as the link list rows (`src/components/app/link-list.tsx`); upload with the Origin `use-file-upload` hook already installed; store in Vercel Blob (private).
**Effort:** M (human) / S (CC) · **Priority:** P1 · **Depends on:** E2 file storage.

### Store campaign drafts in the database

**What:** Drafts are kept on the brand's device today (`localStorage`, one entry per `?draft=` id, `src/lib/campaign-draft.ts`). Once the engine adds the drafts table: save each draft as the brand types and on Save as draft, read the Campaigns page's Draft list from the database, and keep the device copy only as a cache for a dropped connection.
**Why:** Drafts must follow the brand to any phone or laptop (user, 2026-12-02); today they don't leave the device they were started on.
**Effort:** S (human) / S (CC) · **Priority:** P1 · **Depends on:** E2 drafts table. (The earlier "Keep the wizard's draft" item is done on the device: 2026-12-02.)

### One source of truth for counts and states both sides see

**What:** (1) The Submissions badge falls back to the layout's server number after leaving the page, which App Router doesn't refresh on client navigation: refresh it after saves (`router.refresh()`) or read a live count. (2) Creator and brand round the deadline differently (creator rounds hours up, brand rounds down) and the creator can't see a flag: derive both from one function in `src/lib/review.ts` and show the creator "Clippifi is checking" while flagged.
**Why:** The two sides must never disagree about the same clip, and a creator shouldn't read "Brand is overdue" while Clippifi is holding it.
**Effort:** S (human) / S (CC) · **Priority:** P2 · **Depends on:** E2.

### Take back an approved clip that went missing

**What:** When an approved clip is deleted or made private before its money settles, let the brand take that clip's unsettled money back (one clip, not a whole block). Show it on the Approved tab with "Not found on TikTok".
**Why:** PRODUCT.md 2026-12-01: the brand decides about missing clips at every stage until money settles. Today only a block can take back approved money.
**Effort:** S (human) / S (CC) · **Priority:** P2 · **Depends on:** E2 settlement.

### Unit-test the decision rules

**What:** Move approve, reject, undo, flag and block (the 7 states × 5 actions in `review-view.tsx`) into `src/lib` and unit-test them; also test `budgetPartsWithFee` when spend passes the budget (the "left" part goes negative) and the untested wizard guards (rate over $50, minimum views over 1,000,000, unreadable numbers, per-creator cap over the budget, bad content links).
**Why:** These rules move money; today they're only checked by hand in the browser.
**Effort:** M (human) / S (CC) · **Priority:** P2 · **Depends on:** nothing.

## Legal

### One "Terms of Service" link

**What:** Replace the separate Creator Terms, Brand Terms and Privacy links (landing page, footer, sign-in) with one "Terms of Service" link to `/terms`, which already has the other pages in tabs. The documents stay separate.
**Why:** PRODUCT.md 2026-12-01: one place that holds every term, so people accept everything that applies to them.
**Effort:** S (human) / S (CC) · **Priority:** P2 · **Depends on:** nothing.

### Update the legal pages for "no automatic approval"

**What:** The creator terms, brand terms and refund policy (`/terms`, `/terms/brands`, `/refund-policy`) still describe the old 48-hour automatic approval. Bring them in line with the current rules: 72 hours to decide once a clip starts earning, then overdue; the brand always decides, and after 7 days a creator's escalation makes Clippifi check the clip, push the brand and pause new clips; flag, block, clawback of unsettled money and appeals.

**Why:** The app now says nothing is approved automatically. Terms that promise otherwise are a dispute waiting to happen.

**Pros:** Terms match the product; creators and brands get one consistent promise.
**Cons:** Needs a lawyer's review, not just a wording change.

**Context:** Policy decided 2026-11-27 (PRODUCT.md). App copy updated on feat/money-loop; legal pages left alone on purpose so a lawyer edits them.

**Effort:** S (human) / S (CC), plus legal review
**Priority:** P1 before public launch
**Depends on:** a lawyer.

## Completed

- **Design catch-up: D1 to D3 screens to the 2026-11-22 policy** (done 2026-11-22): take-home rates, payout limits, earnings tiers, waiting-for-approval earnings, identity row.

## Docs

### Archive the money-loop plan's review history

**What:** Move the review notes (about 1,300 lines, estimated) out of the money-loop plan in the private repo into an archive file next to it, leaving the plan as the clean rules.

**Why:** PRODUCT.md links to the plan for the full money rules; readers following those links should land on the rules, not on planning-session review notes.

**Context:** Raised by /office-hours (2026-11-19) as an open question and accepted by /plan-ceo-review the same day (D12). The rules are the first ~430 lines; everything after is review history. Keep the plan's headings stable so links from PRODUCT.md still work.

**Effort:** S (human) / S (CC)
**Priority:** P3
**Depends on:** PRODUCT.md written.

### Brand Analytics: client share link

**What:** A read-only link a brand can send to a client or boss showing the Analytics view for one campaign.
**Why:** Agencies pass results on; a link is easier than a CSV and shows Clippifi to every client.
**Context:** Deferred by the analytics /autoplan CEO review (2026-12-09). Needs a public token, expiry and revoke. Builds on `src/lib/brand-analytics.ts`.
**Effort:** M (human) / S (CC) · **Priority:** P2 · **Depends on:** Brand Analytics page, engine E4.

### Brand Analytics: invite a creator to a campaign

**What:** From Top creators, invite a creator straight into a brand's next campaign (notification + a private or priority link).
**Why:** Turns the leaderboard into re-hiring; v1 ships "Copy campaign link" only.
**Context:** Cut from analytics v2 by the eng check (2026-12-10): no private campaigns or creator notifications exist yet.
**Effort:** M (human) / S (CC) · **Priority:** P2 · **Depends on:** engine, notifications.

### Brand Analytics: weekly email, saved views, alerts, benchmarks, best times, use as ad

**What:** Weekly summary email; saved views; alerts (a clip taking off, views falling); compare two campaigns; eCPM against the Clippifi average; best-times-to-post grid; "Use as ad" (Spark Ads code from the creator); ad-equivalent value (labelled estimate). Custom range and compare-to-previous moved into v1 (plan v2, 2026-12-10).
**Why:** Deeper analytics once real campaigns produce enough data.
**Context:** Deferred by the analytics /autoplan CEO review (2026-12-09). Benchmarks and best times need real volume (20+ clips) or they'd be made up.
**Effort:** M each (human) / S (CC) · **Priority:** P3 · **Depends on:** engine E4, real campaigns.
