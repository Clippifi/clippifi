# Clippifi design system

How every Clippifi screen looks and behaves. **Layouts follow the proven patterns of
creator marketplaces** (campaign rails, status tabs, earnings timelines); **the look and
feel follows Apple** (Human Interface Guidelines): calm layered surfaces, clear type,
one accent, soft motion. Built on shadcn/ui with Tailwind 4.

- Tokens: `src/app/globals.css`. Icons: `src/components/icons.tsx` (Phosphor).
- Never hard-code a colour, radius or icon in a screen; use tokens, the icon module and
  the components below.

---

## 0. Rule one: reuse before you build

1. **Look in the ndekoui registry first** (https://ui.ndekocode.dev) for the design, then
   shadcn (`npx shadcn search`, the docs, or `src/components/ui`). ndekoui is built on
   Base UI and ships its own theme; we are on Radix with our own tokens. So we copy an
   ndekoui part's look and motion onto our Radix base in our tokens, and never install
   its theme. If an install is ever worth it, run `--dry-run` first and refuse changes
   to `utils.ts`, `globals.css` and the theme. Dashboard, tabs, switch, spinner, skeleton, drawer, dialog,
   tooltip, dropdown, table, chart and more already exist.
2. **Then the shadcn registries** for a better-styled or animated version:
   Animate UI (`@animate-ui`, in use for the switch), and others such as
   Watermelon UI. Install with the shadcn CLI so the code lands in our repo and we own it.
3. **Then our Clippifi parts** in `src/components/app/` (list in section 7).
4. **Only then build something new**, and make it a reusable part, not a one-off.

When installing, never let the CLI overwrite our customised files (`utils.ts`, `button.tsx`,
`card.tsx`, `badge.tsx`, `sidebar.tsx`, `dialog.tsx`, `drawer.tsx`): answer **no**.
Pin new packages to a release at least two weeks old.

## 1. Principles

1. **Content first.** The number or the clip is the hero of each card. Chrome is quiet.
2. **Soft outlines, calm surfaces.** Cards are white on grey with a soft 1px outline, so parts read as parts (section 3).
3. **One accent, on purpose.** Yellow marks Clippifi's core actions only (section 2).
4. **Say what will happen.** Buttons name the action; empty states say what to do next;
   a disabled button says what's missing.
   No arrows on action buttons (Continue, Join, Connect): the label says it. Arrows stay only where they are the control (carousel previous/next) or a back link.
5. **Honest numbers.** Every money figure shows its currency; estimates say "≈".

## 2. Colour

| Token | Light | Dark | Use |
|---|---|---|---|
| `background` | `#F2F2F2` very light grey | `#1C1C1C` | Page canvas |
| `card` | `#FFFFFF` | `#2A2A2A` | Raised surfaces: cards, sections, the mobile tab bar |
| `card-border` | `#E0E0E0` | white 8% | The soft outline round every card, menu and popover |
| `muted` | `#EFEFEF` | `#363636` | Inner blocks inside cards, tracks, tiles |
| `field` | `#E6E6E6` | `#303030` | Controls (search, fields, switch tracks): one step darker than the surface under them. On the page this value; inside cards, dialogs and menus it becomes `muted` automatically |
| `popover` | `#FFFFFF` | `#323232` | Menus, dialogs, drawers (with shadow) |
| `foreground` | `#252525` charcoal | `#EDEDED` | Headings, primary text, icons |
| `muted-foreground` | `#626262` | `#A3A3A3` | Descriptions, labels, meta, unselected nav |
| `primary` | `#252525` | `#EDEDED` | Neutral main buttons |
| `brand` | **`#FFE873`** | same | Core brand actions and brand moments, with charcoal on top |
| `success` / `-muted` | `#1A8F4C` / `#E3F5EA` | `#4CC77A` | Money, rates, approved, paid, connected |
| `warning` / `-muted` | `#A35B00` / `#FFF1D6` | `#F2B24C` | Pending, needs attention |
| `destructive` / `-muted` | `#D70015` / `#FFE8E8` | `#F06A5E` | Rejected, failed, delete |
| `info` / `-muted` | `#0A64D8` / `#E5EFFF` | `#5AA2F0` | Neutral notices |
| `border` | charcoal 7% | white 7% | Inputs and table row dividers |

**Yellow (brand) is only for money actions and brand moments.** Money actions: Start
earning, Launch a campaign, Join campaign, Submit clip, Connect TikTok, Withdraw, Fund
campaign. Brand moments: the logo, the success tick, empty-state circles, the landing page
and sign-up. Money bars and sliders (a campaign's budget paid out, the Fund amount, the
earnings estimate) use the brand fill (`tone="brand"`: brand-500 in light, brand in dark).
Charts, step bars, rings, radios, chips and badges are neutral or use
their status colour (Joined is success, waiting is warning). **Everything routine is neutral:** Save changes,
Continue/Back in forms, Cancel, Disconnect, filters, View details, Export use charcoal or
grey. Never yellow text on a light surface, never more than one yellow button per view.

**Plain neutrals, no warm tint** (2026-12-09, provisional): greys are true neutral in both
modes, so yellow is the only colour that carries the brand. Light: very light grey page,
white cards, slightly darker grey inner boxes. Dark: neutral charcoal layers, never pure
black, and off-white text, never pure white.

## 3. Surfaces and soft outlines

- **Every card gets a soft 1px outline** (`card-border`, 2026-12-09, provisional), like the
  reference dashboards: white on grey alone is too faint to divide content. It comes free:
  `rounded-card bg-card`, `Card`, menus and popovers get it from `globals.css`; tinted cards
  add `border border-card-border`. Contrast is checked: text 4.5:1+, controls stand apart
  from the surface under them.
- **Three layers:** page (`background`) → raised (`card`) → inner (`muted`). Each step is
  a slightly different shade from the one beneath it.
- **Floating things** (mobile tab bar, active tab pill, menus, dialogs, drawers, toasts)
  get a soft, low-opacity shadow instead of a border.
- **No banners.** No tinted notification boxes on pages (notifications come later as their own feature). A state shows on the thing itself: a badge, a status tile that opens details, the header button. `Notice` is a one-line inline hint (small tone icon, bold title, muted rest).
- The structural lines: a **faint vertical divider** between the desktop sidebar and
  the content, and the same line under the **top bar** (`--sidebar-border`, ~6% opacity).
- **Top bar:** fixed on every app page (56px desktop, 64px phones). Right side: the page's
  **one main button** (`HeaderAction`: New campaign, Add budget, Submit a clip…) then the
  account. Phones add the logo on the left. A page's **primary underline tabs** stick right
  under it (`StickyTabs`). Nothing else lives in the bar.
- **List controls stay pinned:** a page with a long list keeps its status switch, search and
  filters pinned under the bar (`PinnedToolbar`). On phones search folds into an icon that
  opens into a field; secondary choices (campaign, sort, bulk actions) live in one filter
  menu, and active filters show as chips you can clear. Tapping the bottom-bar tab you're on
  scrolls back to the top.
- **Fill holds, lines organise:** white cards and fills group content; inside a card, data
  and structure use hairlines (`border-hairline`, `divide-hairline`): tables, stat strips,
  timelines, lists. Dashed outline = locked. An element never combines fill, border and shadow.
- **Campaign page:** the hero's art melts into its own colour and carries brand, title, brief
  and the main action, edge to edge on phones. Rates are one table with a row per platform.
  Layout follows the space available (container queries), not the screen width.
- **Campaign card:** brand row, a one-line title, then paid / pool ("$1.5K / $4K") with the
  creators and rate chips on the same line, and the budget bar. The rate is a highlighted
  chip ("up to" when platforms pay differently), not a headline. Every card in a row is the same height.
- **Verified brands** always use `VerifiedBadge` from the icons module: Phosphor's `SealCheck`
  with a top-lit gradient from the info colour, a white check and a soft shadow. Never a plain
  check, never a flat seal.
- **Bottom haze (Discover):** a very light fade of the page colour (70% at the edge) pinned to
  the bottom of the screen, so cards rise out of it while scrolling. No blur; clicks pass through.
- **Progress bars** use Animate UI `Progress` (recessed track). Brand fill for money, neutral for steps.
- **Page width:** every app page shares one column, **at most 1400px wide and centred**
  inside the page padding, so moving between Home, Discover, a campaign and My clips never
  changes the frame, and big screens (1920px and up) don't stretch cards, charts and lists.
  Laptops and phones use the full width. **Discover is the exception**: its rails keep the full
  width (the page marks itself with `data-page-width="full"`). Forms (payout account, settings) cap their own
  column inside it for readability. The campaign page caps narrower, at 1280px, because its
  hero and side panel stretch awkwardly.
- **Scrolling rails** (`ScrollRail`): on full-width pages each section is one sideways row
  at every size: swipe on phones, ← → buttons on larger screens, cards running off the
  edge to show there's more. Positioned children need a `relative` parent inside the
  rail, or they widen the page. `CardRail` (grid on desktop) stays for short lists.
- **Lists on phones:** long campaign lists use `CampaignRow`, which shows everything the
  campaign card does: square artwork with the type; brand, title, platforms and status beside it; then the same paid / pool amounts ("$1.5K / $4K"),
  creators, rate chip and budget bar as the campaign card.
- **Sidebar:** 288px open, 72px collapsed. The collapse toggle lives inside the sidebar
  (never in the page, where it would scroll away): beside the logo when open, under the
  symbol in the icon column when collapsed. Collapsed shows only the symbol logo,
  centred icons with room for their fills, labels as tooltips; no text is ever cut off.

**Before finishing any UI work, check:** does every card have its soft outline, and does
each control stand apart from the surface under it (no grey field on the grey page)?

## 4. Type

**Inter variable** (`font-sans`) with the optical-size axis on, so large headings get
display spacing and small text stays open. Money and counts use `tabular-nums`.

Use the **type tokens**, never raw pixel sizes, for everything up to card titles. Each token
is one step smaller on phones (under 768px), so small text stays small and the screen guides
the eye instead of shouting. `cn()` knows them as font sizes.

| Role | Token / class | Phone | Tablet up | Weight | Notes |
|---|---|---|---|---|---|
| Page title | `text-[24px] sm:text-[28px]` | 24 / 30 | 28 / 34 | 700 | tracking −0.025em (`PageHeader`) |
| Section title | `text-[18px] sm:text-[20px]` | 18 | 20 / 28 | 700 | tracking −0.02em |
| Card title | `text-subhead` | 16 / 22 | 17 / 24 | 600 | tracking −0.01em |
| Body | `text-body` | 14 / 20 | 15 / 22 | 400 | |
| Secondary | `text-small` | 13 / 18 | 14 / 20 | 400 | `muted-foreground` |
| Meta, helper | `text-caption` | 12 / 16 | 13 / 18 | 400 | `muted-foreground` |
| Fine print, chips | `text-fine` | 11 / 15 | 12 / 16 | 400–500 | legal notes, timestamps |

Large money figures (hero balances, rates) step down on phones too (e.g. 30 → 40px).
Text fields keep their own size, so phones don't zoom in when they're tapped.

Hierarchy comes from weight and colour: titles in `foreground`, everything supporting in
`muted-foreground`, so screens read calm and refined. Sentence case everywhere.

## 5. Shape, spacing and motion

- **Shape rule: boxes are calm, only controls are pills.** Pick the radius by what the element is:

  | Element | Shape | Token |
  |---|---|---|
  | Holds content: cards, sections, dialogs, drawers, banners, heroes | 12px | `rounded-card` |
  | Sits inside a box: tables, stat strips, inputs for long text, thumbnails | 10px | `rounded-inner` |
  | Small, 44px or less: small thumbnails, icon tiles | 8px | `rounded-thumb` |
  | One line you tap or read as a label: buttons, tabs, chips, filters, search, floating bars | Pill | `rounded-full` |
  | People: avatars | Circle | `rounded-full` |

  1. Anything holding more than one line of content is never a pill.
  2. Nesting always steps down: card, then inner, then thumb. A child is never rounder than its parent.
  3. Use the tokens only. `rounded-2xl`, `rounded-3xl` and custom values like `rounded-[20px]` fail lint in our screens.
- **G2 corners (Apple-style squircles).** Boxes have continuous corners, not plain circular ones.
  - **CSS, the default:** every element on `rounded-card`, `rounded-inner` or `rounded-thumb` (and shadcn's `rounded-sm` to `rounded-xl`) gets `corner-shape: superellipse(1.6)` from `globals.css`, about 60% smoothing. Nothing to add per component. Chrome and Edge draw it; other browsers keep the plain radius. Shadows, rings, borders and `overflow-hidden` follow the curve. `squircle` is the same as a utility, for a box with a custom radius.
  - **`<Squircle>`, for small brand surfaces** (`src/components/ui/squircle.tsx`, built on `@squircle-js/react`): the exact curve in every browser, for fixed tiles where it shows most (`IconTile`). It clips with `clip-path`, so never put a `box-shadow` or ring on the clipped element: wrap it and use `filter: drop-shadow(...)` on the wrapper.
  - **Stays round:** `rounded-full` pills (buttons, tabs, chips, search, floating bars) and avatars.
- Spacing on a 4px grid. Cards pad 20px. Sibling cards sit 16px apart. **Interactive
  rows (sidebar items, list rows, menu items) always keep a gap of at least 4px** so
  hover and selected fills never touch.
- Hover is lighter than selected: hover uses the selected fill at ~55%.
- Icons and labels are muted at rest and **darken to `foreground` on hover and when
  selected**.
- **Motion is subtle only:** springy popovers and dialogs, smooth layout shifts (sliding
  tab pill, tab-bar indicator via Motion `layoutId`), buttons press to 97%. No decorative
  animation. Respect reduced motion.

## 6. Icons

**Phosphor**, **outlined at rest, filled when selected** (active tab, pressed toggle, checked item, current page; the nav stays filled), soft rounded shapes, from `@/components/icons` only. Small
directional marks (carets, arrows, close, check, spinner) use the bold weight. Default
size 20px (`size-5`); 16–18px inside buttons and chips; 22px in icon tiles; 24px in the
mobile tab bar. Icons inherit `currentColor`. Platform logos (TikTok, Instagram, YouTube)
come from `platform-icons.tsx` and sit on their brand-coloured tiles.

## 7. Components (use these, don't rebuild them)

**From shadcn / registries** (`src/components/ui`, `src/components/animate-ui`):
- **Button** (`ui/button`): pills, no borders. Variants: `brand` (yellow, core actions),
  `default` (charcoal), `secondary` (grey), `outline` (white with soft shadow, for use on
  grey), `ghost`, `destructive`, `link`. Sizes: `sm` 32px, `default` 40px, `lg` 48px, icon sizes.
- **Tabs** (`ui/tabs`: Radix + a motion indicator, ndekoui's look in our tokens). One rule on every page:
  - **Underline tabs** (`<TabsList>`, the default): switch between closely related,
    peer-level views of the same page or section, without a reload. Primary level, at the top.
  - **Segmented tabs** (`<TabsList variant="segmented">`): filter, toggle or switch between
    views, formats or states of the exact same content. Secondary level, inside underline tabs.
  - Never use either to go to a different page or an unrelated section.
  Show counts with `<span data-count>3</span>`.
  On phones a segmented row must fit the screen: 13px text, 32px tall, 8px a side (14px
  from `sm`). Keep labels to one short word where you can ("To fix", not "Needs you");
  four or five short tabs fit a 375px phone. A row that still can't fit scrolls inside its
  own lane with an edge fade; it never runs past the page.
- **Switch** (`animate-ui/components/radix/switch`) for settings toggles.
- **Badge** (`ui/badge`): chips. Variants `secondary` (default), `brand`, `success`,
  `warning`, `destructive`, `info`. Always a word, never colour alone.
- **Dialog** and **Drawer** (Vaul): use them through `Confirm` (below), or directly for
  bigger flows. Drawers on phones, dialogs on larger screens.
- **Sizes are rem, never px**: text tokens, spacing and one-off sizes (`text-[1.25rem]`, not `text-[20px]`), so they follow the base and the person's own text size. **Base size on narrow phones**: 100% at 400px wide and up, easing to 91% at 360px (Chrome on a 1080px Android reports 360px wide, Firefox 432px), so small screens breathe. Set once on `html` in globals.css.
- **Toasts**: Sonner (`toast.success`, `toast.error`), one short past-tense sentence. Top middle on every screen (the bottom holds the phone tab bar and fixed action bars).
- **Skeleton** for loading states that mirror the real layout.
- **Sidebar** (`ui/sidebar`): desktop navigation.

**Clippifi parts** (`src/components/app`):
- `PageHeader`: page title + muted description.
- `IconTile`: filled icon on a soft square; tones `brand`, `ink`, `muted`, `success`,
  `warning`, `info`, `danger`, or a platform colour via `className`.
- `Notice`: tinted state banner (`info`, `success`, `warning`, `danger`).
- `EmptyState`: solid yellow circle with a filled icon, bold title, one muted line,
  at most one action.
- `UserAvatar`: the photo, or a soft gradient generated from the person (no initials).
- `Confirm`: asks before consequential actions; drawer on phones, dialog elsewhere.
- `MobileTabBar`: floating detached pill, blurred, active icon in a grey circle.
- Cards and sections: `rounded-card bg-card p-5`, image-first cards for media with a
  dark gradient over the image so text stays readable.

## 8. Money, numbers and time

- USD is the main figure, two decimals: `$1,234.56`. Local estimate as a second line,
  only for naira-paid viewers: `≈ ₦1,850,000 at today's rate`.
- Rates `$1.50 / 1K views` (cards `$1.50/1K`); budgets `$1,469 / $4,000`.
- Large counts compact (`12.4K`) with the exact value in a tooltip.
- Recent times relative ("2h ago"); older ones dates ("Nov 11, 2026").
- Missing values show `—`, never a fake `0`.

## 9. Voice

Short, plain, second person. "Pick up where you left off." · "No public videos yet. Post
on TikTok and your videos will show up here." Errors say what went wrong and how to fix
it. No apologies, no jargon.

## 10. Accessibility

Text contrast at least 4.5:1 in both themes (charcoal on yellow passes; white on yellow
fails). Visible focus rings, for the keyboard only: a thin 2px soft charcoal ring (`ring-2`, `--ring`), never wider, never yellow, and hidden after a mouse or finger press (`FocusModality` + `html[data-input="pointer"]` in globals.css; text fields keep theirs). Hit targets 40px+ (48px on touch). Every icon-only button
has a label. Status never relies on colour alone.
