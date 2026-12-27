# Clippifi design system (the app)

> **The public website has its own system: `WEBSITE.md`.** Nothing below about layout, type or spacing applies there.
> **Shared by both:** the words rule (section 9), the brand yellow, Inter, real parts over drawn ones, and
> restraint. The user's taste for both lives in the `/web-design` skill's `taste/GUIDE.md`; read it before a new screen.

How every Clippifi screen looks and behaves. **Layouts follow the proven patterns of
creator marketplaces** (campaign rails, status tabs, earnings timelines); **the look
follows HeroUI v3**: calm white surfaces on a light grey page, soft shadows instead of
borders, semibold headings, small easy-to-scan text. Built on Radix (shadcn parts) with
HeroUI's styles and tokens on Tailwind 4.

- Tokens: `src/app/globals.css` (imports `@heroui/styles`). Icons: `src/components/icons.tsx` (Gravity UI).
- HeroUI Figma kit (the reference for every value): file `tpGNA44Uprf7Yb43NizRQM`.
- Never hard-code a colour, radius or icon in a screen; use tokens, the icon module and
  the components below.

---

## 0. Rule one: reuse before you build

1. **HeroUI first.** Every size, gap, radius, weight and colour comes from HeroUI's own
   component styles (`@heroui/styles`, the Figma kit). Our parts keep their Radix behaviour
   and wear HeroUI's classes and values (`buttonVariants`, `chipVariants`, `.input`,
   `.table__*`…). Use a HeroUI React component directly only where it is clearly better.
2. **Then the shadcn registries** for a part HeroUI lacks (Animate UI for switch, radio,
   progress). Restyle it to HeroUI's values before use.
3. **Then our Clippifi parts** in `src/components/app/` (list in section 7).
4. **Only then build something new**, and make it a reusable part, not a one-off.

When installing, never let a CLI overwrite our customised files (`utils.ts`, `button.tsx`,
`card.tsx`, `badge.tsx`, `sidebar.tsx`, `dialog.tsx`, `drawer.tsx`): answer **no**.
Pin new packages to a release at least two weeks old.

## 1. Principles

1. **Content first.** The number or the clip is the hero of each card. Chrome is quiet.
2. **Calm surfaces.** White cards with HeroUI's soft surface shadow on a light grey page (section 3).
3. **One accent, on purpose.** The accent is charcoal; yellow marks money actions only (section 2).
4. **Say what will happen.** Buttons name the action; empty states say what to do next;
   a disabled button says what's missing.
   No arrows on action buttons (Continue, Join, Connect): the label says it. Arrows stay only where they are the control (carousel previous/next) or a back link.
5. **Honest numbers.** Every money figure shows its currency; estimates say "≈".

## 2. Colour

HeroUI's default theme, with the accent set to charcoal. Token names are HeroUI's:

| Token | Use |
|---|---|
| `background` | Page canvas: near-white `oklch(0.985)`, a step whiter than HeroUI's default (user, 2026-12-11) |
| `surface` | Cards and sections (white) |
| `surface-secondary` / `-tertiary` | A box inside a card (stat boxes, info rows); tertiary is its hover |
| `overlay` | Menus, popovers, dialogs, drawers, toasts, tooltips |
| `foreground` | Headings, primary text, icons |
| `muted` | **Text** colour for descriptions, labels, meta (not a fill) |
| `default` | Grey fill: secondary buttons, chips, hover on rows |
| `accent` | Charcoal: main neutral buttons, selected controls, focus |
| `field` / `field-*` | Inputs (white with `shadow-field`) |
| `fill` / `segment` | Segmented-tab track and its sliding indicator |
| `border` / `separator` | Lines: table rows, underline tabs, dividers |
| `success` / `warning` / `danger` (+ `-soft`, `-soft-foreground`) | Status. Text on light uses `-soft-foreground` |
| `info` (+ `-soft`, `-soft-foreground`) | Ours: neutral notices, verified |
| `brand` (`#FFDF1E`) | Ours: money actions and brand moments, charcoal text on top |

**Yellow (brand) is only for money actions and brand moments.** Money actions: Start
earning, Launch a campaign, Join campaign, Submit clip, Connect TikTok, Withdraw, Fund
campaign. Brand moments: the logo, the success tick, the landing page
and sign-up. Money bars and sliders (a campaign's budget paid out, the Fund amount, the
earnings estimate) use the brand fill. Charts, step bars, rings, radios, chips and badges
are neutral or use their status colour, **except Analytics charts**, which use the analytics palette
(`viz-blue` views, `viz-pink` likes and engagement, `viz-violet` comments, `viz-orange` shares and eCPM,
`viz-money` = brand yellow for spend) so the dashboard feels alive (user, 2026-12-11). **Top number boxes** share one set on every dashboard, the one on creator Analytics: blue, yellow, grey, green. Views stay blue, money yellow, clips grey; boxes of one kind (Earnings) take the four in order (user, 2026-12-25). **Everything routine is neutral:** Save changes,
Continue/Back in forms, Cancel, Disconnect, filters, View details, Export use charcoal or
grey. Never yellow text on a light surface, never more than one yellow button per view.

## 3. Surfaces

- **Three layers:** page (`background`) → card (`surface` + `shadow-surface`) → inner box
  (`surface-secondary`, no shadow). `rounded-card bg-surface` and `rounded-inner bg-surface`
  get the surface shadow automatically from `globals.css`.
- **Floating things** (menus, popovers, dialogs, drawers, toasts, tooltips, the mobile tab
  bar) use `bg-overlay shadow-overlay`. No borders on surfaces; lines only organise data
  (table rows, lists, underline tabs) with `border-separator` / `divide-separator`.
- **No banners.** No tinted notification boxes on pages. A state shows on the thing itself: a badge, a status tile that opens details, the header button. `Notice` is a one-line inline hint (small tone icon, bold title, muted rest).
- The structural lines: a **faint vertical divider** between the desktop sidebar and
  the content, and the same line under the **top bar** (`--sidebar-border`).
- **Top bar:** fixed on every app page (56px desktop, 64px phones). Right side: the page's
  **one main button** (`HeaderAction`: New campaign, Add budget, Submit a clip…) then the
  account. Phones add the logo on the left. A page's **primary underline tabs** stick right
  under it (`StickyTabs`). Nothing else lives in the bar.
- **List controls stay pinned:** a page with a long list keeps its status switch, search and
  filters pinned under the bar (`PinnedToolbar`). On phones search folds into an icon that
  opens into a field; secondary choices (campaign, sort, bulk actions) live in one filter
  menu, and active filters show as chips you can clear. Tapping the bottom-bar tab you're on
  scrolls back to the top.
- **Campaign page:** the hero's art melts into its own colour and carries brand, title, brief
  and the main action, edge to edge on phones. Rates are one table with a row per platform.
  Layout follows the space available (container queries), not the screen width.
- **Campaign card:** brand row, a one-line title, then paid / pool ("$1.5K / $4K") with the
  creators and rate chips on the same line, and the budget bar. The rate is a highlighted
  chip ("up to" when platforms pay differently), not a headline. Every card in a row is the same height.
- **Verified brands** always use `VerifiedBadge` from the icons module (Phosphor `SealCheck`
  with a top-lit info gradient). Never a plain check, never a flat seal.
- **Bottom haze (Discover):** a very light fade of the page colour pinned to the bottom of
  the screen, so cards rise out of it while scrolling. No blur; clicks pass through.
- **Progress bars** use Animate UI `Progress` with HeroUI's track (`bg-default`, 8px, `rounded-sm`). Brand fill for money, neutral for steps.
- **Page width:** every app page shares one centred column: **1400px for brands**, **64rem (about
  1,000px) for creators**, where one person's clips and money read better narrow.
  **Discover is the exception**: its rails keep the full width (`data-page-width="full"`).
  Forms cap their own column inside it. The campaign page caps at 1280px.
- **Scrolling rails** (`ScrollRail`): on full-width pages each section is one sideways row
  at every size: swipe on phones, ← → buttons on larger screens. `CardRail` (grid on
  desktop) stays for short lists.
- **Lists on phones:** long campaign lists use `CampaignRow`, which shows everything the
  campaign card does.
- **Sidebar:** 288px open, 72px collapsed. Items are 36px tall, 14px text, 16px icons,
  `rounded-xl`; group labels 12px medium muted. The collapse toggle lives inside the sidebar.

## 4. Type

**Inter variable** (`font-sans`). Money and counts use `tabular-nums`. One scale at every
width (HeroUI's), so small text stays small and the screen guides the eye.

| Role | Token | Size / line | Weight |
|---|---|---|---|
| The one main number on a screen (balance, lifetime earned) | `text-hero` | 36 / 40 | 600 |
| Page title | `text-page` | 24 / 32 | 600 |
| Section title | `text-section` | 18 / 28 | 600 |
| Stat number in a box | `text-stat` | 18 / 28 | 600 |
| Card title | `text-subhead` | 16 / 24 | 600 (500 in dialogs, per HeroUI) |
| Body, labels | `text-body` / `text-small` (`text-sm`) | 14 / 24, 14 / 20 | 400; labels 500 |
| Descriptions, helper, errors, chips | `text-caption` / `text-xs` | 12 / 20 | 400; chips 500 |
| Fine print | `text-fine` | 12 / 16 | 400–500 |

**Weights:** semibold (600) only for headings and numbers; labels, titles of rows and
buttons are medium (500); everything else regular. No negative letter-spacing.
Hierarchy comes from weight and colour: titles in `foreground`, everything supporting in
`muted`. Sentence case everywhere. Text fields keep 16px on phones so they don't zoom.

## 5. Shape, spacing and motion

- **Radius follows HeroUI** (base 8px):

  | Element | Radius | Token |
  |---|---|---|
  | Cards, sections | 24px | `rounded-card` |
  | Boxes inside a card: stat boxes, tables, list rows, inputs for long text | 16px | `rounded-inner` |
  | Thumbnails, icon tiles | 12px | `rounded-thumb` / `rounded-xl` |
  | Menus, popovers, dialogs, toasts | 24px | `rounded-3xl` |
  | Menu items | 16px | `rounded-2xl` |
  | Fields | HeroUI field radius | `rounded-field` |
  | Buttons, tabs, chips, search, floating bars | Pill | `rounded-3xl` / `rounded-full` |
  | People: avatars | Circle | `rounded-full` |

  Nesting always steps down; a child is never rounder than its parent. One-off values
  (`rounded-[20px]`) and steps past `3xl` fail lint.
- **G2 corners:** every box on the radius tokens gets `corner-shape: superellipse(1.6)` from
  `globals.css` (Chrome, Edge). `<Squircle>` gives the exact curve everywhere for small tiles.
- **Spacing** on a 4px grid, HeroUI values: cards pad 16px with 12px between their parts;
  sibling cards 16px apart; fields stack label → input → help with 4px; form groups 24px.
  Buttons 40px tall on phones, 36px from `md` (sm 32px). Segmented tabs 32px.
- **Filters sit right above their data:** tabs, search, campaign and date pickers go directly
  over the cards or list they control, 16px apart (`FILTER_GAP` in `page-header.tsx`), left or
  right as suits the page, never floating apart. When filters live in the header, pass them as
  `PageHeader`'s `aside`: on the right, level with the bottom of the title block, dropping below
  it on narrow screens. `PinnedToolbar` keeps its padding only for covering scrolled content, so it
  adds no extra space. Page actions (New campaign, Export) go in the top bar via `HeaderAction`.
- Hover: rows and ghost buttons take the `default` fill; tabs fade to 70%.
- **Motion is subtle only:** springy popovers and dialogs, smooth layout shifts (sliding
  tab pill, tab-bar indicator), buttons press slightly. No decorative animation. Respect
  reduced motion.

## 6. Icons

**Gravity UI** (HeroUI's set) from `@/components/icons` only, 16px by default (`size-4`),
20px in tiles, 24px in the mobile tab bar. Where Gravity has a filled twin the icon fills
when selected. **Navigation (sidebar, tab bar) is always filled** and uses Phosphor's filled
set, because Gravity has fills for only a few icons; Analytics is the pie-slice chart.
Platform logos (TikTok, Instagram, YouTube) and `VerifiedBadge` stay Phosphor. Icons inherit
`currentColor`.
## 6b. Charts and number tiles

**GoodUI** (goodui.dev, free MIT parts copied in with the shadcn CLI to `src/components/goodui`, ours to
edit): `KpiTrend` / `KpiTrendGroup` (numbers roll in, the change badge pops, sparklines draw themselves),
`AreaChart` (draws in, scrub to read any day with a rolling headline; we added a dashed earlier period and
header slots), `DonutChart`. Their shadcn colour names are mapped to HeroUI's. Simple bars stay on our
Recharts `AnalyticsChart`. A dashboard reads **numbers first** (grouped tiles), **then charts, then lists**
(five rows, "Show all"). The big chart's total is the page's one 36px number; tiles use 24px.

**One job per element** (user, 2026-12-15). A number tile is a label and its number. Nothing is
written under it, no "x% of views" and no "17 approved". The definition sits behind the label's
**dotted underline** (`InfoLabel`: hover on desktop, tap for a drawer on phones). A card's title has
no subtitle. Extra facts get their own place: a tile, a card, or the page that owns them. A small
trend line under a number only where the page has no big chart (brand Home).

**Brand Home** answers "is my spend working, and what needs me?" and fits on about one screen, with no
big chart (user, 2026-12-16). A Performance strip (Views, Spend, eCPM, Free views: value, change, small
trend line in the metric colour), then Needs attention (2 × 2 counts linking to their lists, zero muted)
beside a compact Budget (one campaign at a time, the one running out soonest first, with a picker), Top clips (four 3:4 covers with views) beside Top clippers, and Insights full
width. Cards in a row carry equal weight. The full picture lives in Analytics ("See analytics" keeps the range).

## 6c. Loading

A page's `loading.tsx` renders **the real components** inside `<LoadingProvider>` (`components/app/loadable.tsx`), fed placeholder data of realistic length (`lib/placeholders.ts`).
- **Primitives:** loading-aware parts paint themselves as the one Skeleton shimmer, at exactly their loaded size:
  - `LoadingText`: the real words under the shimmer
  - `LoadingAvatar`: a circle
  - `LoadingImage`: a rectangle in the item's own radius
  - `LoadingButton`: a pill over the real button
  - number tiles: the same markup, painted over
- **Nothing shifts:** a loading screen is the page itself, so nothing moves when data arrives. Check it by measuring card positions loading vs loaded on a slowed network.
- **Already loading-aware:** headers, number tiles, hero cards, campaign rows and cards, rails, clip and round cards, and brand Home.
- **Rule for new components:** a component that shows data uses the primitives, so it can draw its own skeleton. Never build a separate `*Skeleton` copy of a layout. `components/app/skeletons.tsx` only covers parts that aren't loading-aware yet.
- **Server components:** import the named primitives (`LoadingText`, …). A client module's object can't be dotted into from a server component; its fields arrive `undefined`.

## 7. Components (use these, don't rebuild them)

**From shadcn / registries** (`src/components/ui`, `src/components/animate-ui`):
- **Button** (`ui/button`, HeroUI `buttonVariants` on a Radix Slot): pills. Variants: `brand`
  (yellow, money actions), `default` (charcoal accent), `secondary` (grey), `outline`, `ghost`,
  `destructive` (soft red), `link`. Sizes: `sm` 32px, `default` 40/36px, `lg`, icon sizes.
- **Tabs** (`ui/tabs`: Radix + a motion indicator in HeroUI's look). One rule on every page:
  - **Underline tabs** (`<TabsList>`, the default): switch between closely related,
    peer-level views of the same page or section, without a reload. Primary level, at the top.
  - **Segmented tabs** (`<TabsList variant="segmented">`): filter, toggle or switch between
    views, formats or states of the exact same content. Secondary level, inside underline tabs.
  - Never use either to go to a different page or an unrelated section.
  Show counts with `<span data-count>3</span>`.
  Segmented: a `bg-fill` track, 32px tabs, 14px medium text, 12px a side (16px from `sm`). Keep labels to one short word where you can ("To fix", not "Needs you");
  four or five short tabs fit a 375px phone. A row that still can't fit scrolls inside its
  own lane with an edge fade; it never runs past the page.
- **Switch** (`animate-ui/components/radix/switch`) for settings toggles.
- **Badge** (`ui/badge`, HeroUI `chipVariants`): chips, 12px medium. Variants `secondary` (default), `brand`, `success`,
  `warning`, `destructive`, `info`. Always a word, never colour alone.
- **Dialog** and **Drawer** (Vaul): use them through `Confirm` (below), or directly for
  bigger flows. Drawers on phones, dialogs on larger screens.
- **Sizes are rem, never px**: text tokens, spacing and one-off sizes (`text-[1.25rem]`, not `text-[20px]`), so they follow the base and the person's own text size. **Base size on narrow phones**: 100% at 400px wide and up, easing to 91% at 360px (Chrome on a 1080px Android reports 360px wide, Firefox 432px), so small screens breathe. Set once on `html` in globals.css.
- **Toasts**: Sonner (`toast.success`, `toast.error`), one short past-tense sentence. Top middle on every screen (the bottom holds the phone tab bar and fixed action bars).
- **Skeleton** for loading states that mirror the real layout.
- **Sidebar** (`ui/sidebar`): desktop navigation.

**Clippifi parts** (`src/components/app`):
- `PageHeader`: the page title. A rule people must know goes behind `info`, not in a line under it (section 9).
- `IconTile`: filled icon on a soft square; tones `brand`, `ink`, `muted`, `success`,
  `warning`, `info`, `danger`, or a platform colour via `className`.
- `Notice`: a one-line inline hint, no tinted box (`info`, `success`, `warning`, `danger`).
- `EmptyState`: grey circle with a filled icon, bold title, a muted line only when needed (section 9),
  at most one action.
- `UserAvatar`: the photo, or a soft gradient generated from the person (no initials).
- `Confirm`: asks before consequential actions; drawer on phones, dialog elsewhere.
- `MobileTabBar`: floating detached pill, blurred, active icon in a grey circle.
- Cards and sections: `rounded-card bg-surface p-4`, image-first cards for media with a
  dark gradient over the image so text stays readable.

## 8. Money, numbers and time

- USD is the main figure, two decimals: `$1,234.56`. Local estimate as a second line,
  only for naira-paid viewers: `≈ ₦1,850,000 at today's rate`.
- Rates `$1.50 / 1K views` (cards `$1.50/1K`); budgets `$1,469 / $4,000`.
- Large counts compact (`12.4K`) with the exact value in a tooltip on desktop.
- Recent times relative ("2h ago"); older ones dates ("Nov 11, 2026").
- Missing values show `—`, never a fake `0`.

## 9. Words: show it, don't explain it

The user's firmest rule (2026-12-25), shared with the website (`WEBSITE.md`) and the
`/web-design` skill. **If the screen already shows it, don't write it.** The earnings slider is
the example: views and dollars move together as you drag, so it needs no sentence.

- **A number stands alone:** its label and the figure. No sentence, estimate note or cheer beside it.
- **One field, one piece of data.** In a table, list or card a money field holds the money and a name
  field the name. Nothing extra under it.
- **Every row and card is built the same.** If some rows would have an extra line and others not, no
  row gets it. Something needing attention gets a chip, its own column, or a pop-up behind a label.
- **No line under a title** saying what the section is.
- **Empty states:** a title and a button. Add a line only for something neither one says.
- **Never say it twice.** If a chip, button or another part of the page says it, cut the text.
- **No notes about how the app works or was built.**
- **Definitions** go behind the label's dotted underline, in one short sentence.

**Keep the words people need:** campaign rules, deadlines, what costs or loses them money, privacy,
what an action will do before they confirm it, and errors with the fix. One short line each.

**Before a screen is done,** cover each sentence: if someone would still know what to do, delete it.
Cut the extra words, never the information (a clip still shows its rate, minimum and maximum).

Plain, second person. No apologies, no jargon.

## 10. Accessibility

Text contrast at least 4.5:1 in both themes (charcoal on yellow passes; white on yellow
fails). Visible focus rings, for the keyboard only: a thin 2px soft charcoal ring (`ring-2 ring-focus`), never wider, never yellow, and hidden after a mouse or finger press (`FocusModality` + `html[data-input="pointer"]` in globals.css; text fields keep theirs). Hit targets 40px+ (48px on touch). Every icon-only button
has a label. Status never relies on colour alone.
