# Clippifi website design system

For the public pages people see first: the landing page and anything like it. The app has its own
system (`DESIGN.md`). The app is used every day, so it is compact and quiet. The website is seen
once, so it is big, open and moving. **Never bring app layouts here**: no plain card grids or stat boxes
(a bento is fine when its boxes tell one moving story, like "One place, two sides"), no small headings, no rounded sheets sliding over each other.

What they share: Inter, brand yellow, the logo, the icons and the corner radius tokens.

## Words

Same rule as the app (`DESIGN.md`, section 9): **show it, don't explain it.** If the picture, number
or moving part already says it, don't write it. One headline and at most one short line per section.

## Spacing

Measured on seven well-made sites: content in one section sits about 180 to 290px from the next.

| Where | Token | Phone → desktop |
|---|---|---|
| Above and below every section | `py-section` | 72 → 136px (so 144 → 272px between sections) |
| Heading to its content | `mt-head` | 48 → 72px |
| Heading to its line of text, when stacked | `gap-6` | 24px |
| Between clips or pictures | `gap-4` | 16px |
| Page width | `max-w-7xl px-4 sm:px-6 lg:px-8` | lines up with the logo in the nav |

When in doubt, more space. A section that feels close to its neighbour is a bug.

## Type

| Role | Token | Size |
|---|---|---|
| Hero headline, once per page | `text-display font-semibold` | 44 → 80px, tight lines |
| Section headings | `text-title font-semibold` | 32 → 48px |
| Big numbers inside a section | up to 40px | never as big as the section heading |
| Titles inside a box | `text-2xl lg:text-[1.75rem] font-semibold` | 24 → 28px |
| The line beside a heading | `text-lede` | 18 → 20px |
| Smallest text allowed | `text-sm` | 14px |

- **The hero leads.** Each level is clearly smaller than the one above it: hero, section heading, number, box title, text. Two levels never share a size.
- One heading and one short line per section. No labels above headings, no captions, no notes.

## Layout

- The hero is centred. **Section headings sit on the left**, with their line of text at the right on
  desktop, level with the last line of the heading.
- Pictures and clips may run past the page width. Their ends fade out, so nothing is cut by the screen.
- No two sections in a row share a layout.

## Colour

- Yellow owns the hero, then money, and soft gradients inside a bento (yellow, warm white, charcoal). White carries the rest, so the clips bring the colour.
- **Sections never meet at a hard edge.** Yellow melts into white over 320 to 736px (`melt`, about 42% of the screen's width), and the next section starts on its palest part. A short fade looks squeezed.
- **The nav has no bar and no line.** Yellow pours from the top edge and melts away under the links. It stays light (half strength at most), so it never competes with the sections.
- Dark buttons on yellow use `ink`.

## Motion

- **Nothing half finished.** People shown on the page have real photos, never colour circles or other stand-ins. If a section can't be finished properly, leave it out.
- **Never repeat a kind of picture.** Clips belong to the wall and "One place, two sides"; every other section brings its own (objects, stickers, charts).
  The one exception is the "how it works" film (`landing/film`): it follows a single podcast, and its phone version has its own camera (`PHONE_CAMERA`), not a smaller copy.
- Every section has one thing that moves and tells its story by moving. The rest stays still.
- Text is visible at once; it never waits for a scroll animation.
- Clips load a still first and play only while on screen. With motion switched off, everything is still.
- **The crowd is printed in ink dots** (`texture/PrintedPhoto`) in the hero and the footer, and turns into real people in colour around the pointer. It belongs to the crowd only; clips and other pictures stay as they are.
