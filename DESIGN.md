# DESIGN - Danny Suggi Saputra, playable portfolio

The single source of truth for visual decisions. Tokens live in `app/globals.css` (`@theme`), shared components in `components/ui/`. If a style is not expressible with these tokens and components, change this file first.

## Direction

A portfolio you can operate, not a sales page. Deep indigo ground, ivory type and one brass accent. Each section has a centrepiece the visitor can try: a demo, a timeline, a skill explorer. Bricolage Grotesque sets the headings and result numbers. Use Plus Jakarta Sans for body text and controls, with one line in italic Georgia for the homepage specialty. Controls are pills; small labels are uppercase.

This look was approved as a working prototype (`docs/superpowers/specs/2026-11-28-playable-portfolio-prototype.html`). It replaces the earlier one-typeface, sentence-case-label rule (plan confirmation C0). Switching back is two edits: `--font-display` and `.type-label`.

## Homepage

The masthead pairs a brass monogram and Danny’s name with section links and a contact action. Story pages keep the side menu. The opener pairs a two-line engineering introduction with a monochrome portrait cut out over a brass disc, fine orbit marks and a hand-drawn flourish. The green dot indicates availability. A ruled row links directly to evidence. Lead with payments, then automation. Keep the production story and the separate reliability exercise clearly identified. On phones keep contact at the top and section links in the bottom bar.

## Tokens

### Color (dark only)

Contrast is the WCAG 2.x ratio, computed from the hex values. AA for normal text needs 4.5 : 1.

| Token | Value | Use | On `bg` | On `surface` |
|---|---|---|---|---|
| `bg` | `#0f1a2e` | Page ground (indigo) | - | - |
| `surface` | `#16243f` | Raised blocks: cards, panels | - | - |
| `surface-2` | `#1d2f52` | Hover, pressed and selected surface | - | - |
| `line` | `#2c3d61` | Hairlines, card and control borders | decorative | decorative |
| `line-strong` | `#33456d` | Device bezels, stronger borders | decorative | decorative |
| `fg` | `#f1ead9` | Primary text (ivory) | 14.50 : 1 | 12.89 : 1 |
| `muted` | `#a3b3cf` | Secondary text, labels, metadata | 8.20 : 1 | 7.29 : 1 |
| `accent` | `#d9a441` | Brass: actions, result numbers, active states | 7.73 : 1 | 6.87 : 1 |
| `accent-hover` | `#e3b253` | Primary button hover only | - | - |
| `accent-fg` | `#1b1405` | Text on `accent` backgrounds | 8.13 : 1 on `accent` | 9.37 : 1 on `accent-hover` |
| `ok` | `#7bd6a0` | Green: finished or found states only | 9.91 : 1 | 8.81 : 1 |
| `ok-fg` | `#06240f` | Text on `ok` backgrounds | 9.45 : 1 on `ok` | - |
| `device` | `#0a1220` | Device frame glass in demos | - | - |
| `screen` | `#101b31` | Device screen ground in demos | - | - |
| `board` | `#b78a55` | The wooden cutting board in the Kasep demo (top of its gradient) | - | - |
| `board-dark` | `#94693a` | The same board, bottom of its gradient | - | - |
| `board-fg` | `#2c1c08` | Words written on the board, at 19px bold or larger only (large text needs 3 : 1) | 5.31 : 1 on `board` | 3.40 : 1 on `board-dark` |

The four text colours also pass on the other grounds they can sit on:

| Text | On `surface-2` | On `device` | On `screen` |
|---|---|---|---|
| `fg` | 11.08 : 1 | 15.63 : 1 | 14.32 : 1 |
| `muted` | 6.27 : 1 | 8.84 : 1 | 8.10 : 1 |
| `accent` | 5.91 : 1 | 8.33 : 1 | 7.63 : 1 |
| `ok` | 7.57 : 1 | 10.68 : 1 | 9.78 : 1 |

Every text pair passes WCAG AA (lowest is `accent` on `surface-2`, 5.91 : 1). `line` (1.61 : 1 on `bg`) and `line-strong` (1.83 : 1) are decorative: a border is never the only sign of a control or a state. There is no `subtle` token any more; use `muted`.

### Type

| Role | Class | Font | Size and line height | Notes |
|---|---|---|---|---|
| Display (h1) | `.type-display` | Bricolage Grotesque 800 | `clamp(2.25rem, 5.2vw, 4rem)` / 1.02, tracking -0.02em | One per page |
| Section title (h2) | `.type-title` | Bricolage Grotesque 800 | `clamp(1.875rem, 4vw, 2.875rem)` / 1.05, tracking -0.02em | One per section |
| Heading (h3) | `.type-heading` | Bricolage Grotesque 700 | 1.3125rem / 1.2 | |
| Number | `.type-number` | Bricolage Grotesque 800 | `clamp(2.25rem, 4vw, 3rem)` / 1, tabular figures | Result numbers, in `accent` |
| Body | (default) | Plus Jakarta Sans 400 | 1.0625rem / 1.65 | Max 65ch (`.measure`) |
| Small | `.type-small` | Plus Jakarta Sans 400 | 0.875rem / 1.55 | |
| Label | `.type-label` | Plus Jakarta Sans 700 | 0.72rem / 1.4, uppercase, tracking 0.09em | Tags, field labels, the "Try it" pill |

`--font-mono` is the system monospace stack. It appears in one kind of place only: the block under a demo's steps that shows the data a run returned.

The ingredient drawings in the Kasep demo (`components/demos/kasep/icons.tsx`) are illustrations of food and carry their own colours; they are not interface colours and have no tokens.

Both families load through `next/font/google` with `display: swap`: `--font-jakarta` (body, `--font-sans`) and `--font-bricolage` (display). `--font-display` falls back to the body face, then the system face. `h1`, `h2` and `h3` use the display face even without a type class.

**Why these two**
- Plus Jakarta Sans: designed in Indonesia by Tokotype for Jakarta's city identity, a real link to a Bandung-based engineer. Open letterforms that read easily for non-technical readers.
- Bricolage Grotesque: a heavy, slightly irregular grotesque that gives headings and result numbers a voice of their own without a serif or a monospace costume.

**Type rules**
- The display face is for headings and numbers only. Never for body copy, labels or controls.
- Uppercase is for `.type-label` only, and only for short labels (a few words). Never for sentences.
- No monospace as decoration. Monospace appears only where a demo shows real code or data output.

### Space and layout

- 4px base. Common steps: 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Home page shell (`.shell`): max 1320px, a 200px side menu beside the content above 900px, a bottom bar at 900px and below, side gutter 16px.
- Container (`.container-page`): max 72rem, side gutter 1.25rem (mobile) / 2rem (>= 768px).
- Layout is left-aligned. Line length: body text max `65ch`, section intros max `60ch`.
- No horizontal page scroll at 390, 768, 1180 and 1440 wide.

### Shape and depth

| Token | Value | Use |
|---|---|---|
| `--radius-tag` | 999px | Tags, the "Try it" pill |
| `--radius-control` | 999px | Buttons, chips |
| `--radius-tile` | 14px | Small tiles inside a card, inputs, list rows, the two-line project tabs, the screen of a panel demo |
| `--radius-card` | 20px | Cards, panels, media, the frame of a panel demo |
| `--radius-phone` | 34px | The phone frame around a demo |
| `--radius-phone-screen` | 26px | The screen inside that phone frame |
| `--shadow-frame` | 0 40px 70px -30px black 80% | The portrait photo, the story poster |
| `--shadow-float` | 0 16px 30px -12px black 70% | The small tags floating over the portrait or poster |
| `--shadow-glow` | 0 0 16px -2px accent | The lit bar on the experience timeline |
| `--shadow-ring` | 0 0 0 4px accent 25% | The ring around the timeline slider's thumb |
| `--shadow-dot` | 0 0 7px accent | A lit dot in the awards dot field |
| `--shadow-device` | 0 30px 60px -20px black 70% | The device frame (phone or panel) in a demo |
| `--shadow-teaser` | 0 18px 40px -22px accent | The story teaser, on hover |
| `--radius-box` | 8px | The box a scan draws around something it found on a demo's screen |
| `--shadow-item` | 0 6px 5px black 35% | Under an ingredient lying on the Kasep board (a drop shadow on the drawing) |
| `--shadow-scan` | 0 0 18px 4px ok | The glow of the scan line on the Kasep board |

- Depth comes from the `surface` steps and `line` hairlines.
- Gradients and shadows are allowed in seven places only: the page glow (one soft brass radial light at the top right, set on `html` so it covers the whole canvas even on a short page), device frames in demos and what is on their screens (the Kasep board, the ingredients on it and its scan line), the portrait frame with its floating tags, the story poster, the story teaser, the experience timeline (the lit bar and the slider thumb), and the awards dot field (the lit dots). Nowhere else. Shadows come from the nine shadow tokens.
- Colour values are written only in the `@theme` block of `app/globals.css`; `e2e/tokens.spec.ts` fails on a literal anywhere else in the stylesheet. Four places outside the stylesheet write colours themselves and are the only exceptions:
  - `app/opengraph-image.tsx` (the social image) writes `bg`, `fg`, `muted`, `accent` and `line` out as hex. `e2e/meta.spec.ts` fails if any colour in that file is not a token value.
  - `app/layout.tsx` sets the browser `themeColor` to the `bg` value; metadata cannot read CSS variables. `e2e/meta.spec.ts` fails if it is not `--color-bg`.
  - `components/demos/kasep/icons.tsx` holds the ingredient illustrations copied from the prototype (an egg, a tomato, a fish and so on). They are pictures of food, not interface colours, and appear only on the Kasep board.
  - `components/backdrop/CloudCanvas.tsx` draws each dot as a white, soft-edged sprite. The white is an alpha mask, not a colour on screen: the dots are tinted with `--color-accent`, read from the page at start.
- No glass. Backdrop blur only on the bottom bar, which sits over scrolling content.

## Components (`components/ui/`)

| Component | Contract |
|---|---|
| `SectionHead` | `id`, `title`, optional `sub`, optional `tryHint`. Renders the one `h2` of a section with `id="<id>-title"`, the intro line in `muted`, and a `TryHint` when given. |
| `TryHint` | `children`. The brass "Try it" pill plus one line saying what the visitor can operate. |
| `Button` | `variant: primary \| secondary \| ghost`, `href`, `external`. Pill. Primary = `accent` background + `accent-fg` text. Min height 44px. |
| `Tilt` | `max` (degrees, default 4). Pointer tilt wrapper (mouse only), used on the portrait. The pointer is read on an outer box that never tilts; the inner box leans. Transform only. |
| `CopyEmailButton` | `email`, `location`. Copies the email address, says "Copied", and sends the `email_copy` click event. |

Section-specific pieces (demo frames, the timeline, the dot field, story panels) are styled by named classes in `app/globals.css`, built from the same tokens. Rule: no one-off colours, radii or font declarations inside components.

## Rules

- **Accent budget:** brass is for actions (primary buttons, links), result numbers and active states (current tab, current step, focus ring, the "Try it" pill). Never for body text or decoration.
- **Green budget:** `ok` appears only when something is finished or found (a completed step, a matched item, the "now" badge). Never as a second accent.
- **Do not:** purple or blue gradients, glassmorphism, three identical icon cards, emoji as icons, centred-everything layouts, decorative blobs.
- One clear headline per section. Whitespace beats more content.
- Icons (small inline SVGs, no icon library) are functional only (arrows, external link), always `aria-hidden` next to a text label.
- Every demo shows its simulation line.

## Accessibility

- WCAG AA contrast for all text (see the tables above).
- Visible focus: 2px `accent` outline, 3px offset, on every interactive element (`:focus-visible`).
- Semantic headings: one `h1` per page, one `h2` per section, `h3` inside.
- All images through `next/image` with meaningful `alt`; decorative art is `aria-hidden`.
- Tap targets >= 44 x 44px on touch. Every control works from the keyboard.
- Names, roles, dates, notes, skills, awards, contact and every story are in the server HTML. A `<noscript>` list links every project story.

## Motion and 3D

- **Scroll motion** is CSS only: scroll-driven animations (`animation-timeline: view()`) on `[data-reveal]` elements. A part rises 44px and tips upright from 8 degrees (`@keyframes rise-tilt`) between `entry 0%` and `cover 22%`. Where scroll-driven animations are not supported, content is shown at once. Transform and opacity only.
- **Progress bar**: a 3px `accent` bar fixed at the top of the window, filling left to right on the page's scroll timeline (`scroll(root)`). Without scroll timelines, and under reduced motion (which switches that animation off), a small script sets `--p` on scroll and the bar follows it as `scaleX(var(--p))`.
- **3D backdrop** is plain three.js (no React renderer): a cloud of brass dots (`accent`, additive blending) on a fixed, click-through canvas behind the shell. It is centred on the portrait in About, then fades on the homepage or docks under the story menu and moves between six shapes as the visitor scrolls (`lib/cloud/shapes.ts`, `lib/cloud/placement.ts`). Its chunk loads after `window.load`, the visitor's first interaction and idle time. It never loads under reduced motion, save-data, 2 or fewer CPU cores, 2 GB or less device memory, or missing WebGL (`lib/can-render-3d.ts`, `lib/use-deferred-load.ts`).
- **3D never covers content.** After About it hides on the homepage. It hides when the menu has under 190px free, and when there is no menu (phones).
- **Reduced motion** (`prefers-reduced-motion: reduce`): no autonomous animation, no 3D, no tilt, and every timed demo sequence completes instantly.
- Pointer tilt (`Tilt`) is mouse only and transform only.
