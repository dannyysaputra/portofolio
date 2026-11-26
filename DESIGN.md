# DESIGN — Danny Suggi Saputra, sales page

The single source of truth for visual decisions. Tokens live in `app/globals.css` (`@theme`), shared components in `components/ui/`. If a style is not expressible with these tokens and components, change this file first.

## Direction

A dark, editorial page for a serious engineer. Calm, warm off-black surfaces, bone-white type, and one signal-orange accent that marks only two things: **actions** and **results**. One confident sans, Plus Jakarta Sans, carries the voice through weight contrast alone: heavy headlines, calm body, plain sentence-case labels.

## Tokens

### Color (dark only)

| Token | Value | Use | Contrast on `bg` |
|---|---|---|---|
| `bg` | `#0e0d0b` | Page background | — |
| `surface` | `#171512` | Raised blocks (cards, details) | — |
| `surface-2` | `#1f1d19` | Hover / pressed surface | — |
| `line` | `#2e2b26` | Hairlines, dividers, card borders | decorative |
| `line-strong` | `#4a453d` | Secondary button border | decorative |
| `fg` | `#ece6da` | Primary text (bone) | 15.6 : 1 |
| `muted` | `#a59e91` | Body copy, secondary text | 7.3 : 1 |
| `subtle` | `#8a8378` | Labels, metadata | 5.2 : 1 |
| `accent` | `#ff5b1f` | CTAs and result numbers **only** | 6.3 : 1 |
| `accent-hover` | `#ff7240` | Primary button hover only | — |
| `accent-fg` | `#0e0d0b` | Text on accent backgrounds | 6.3 : 1 |

All text pairs pass WCAG AA (>= 4.5 : 1), including on `surface`. No other hues. No gradients.

### Type

| Role | Font | Size | Notes |
|---|---|---|---|
| Display (h1) | Plus Jakarta Sans 800 | `clamp(2.5rem, 6.2vw, 4.75rem)` / 1.04, tracking -0.015em, word-spacing 0.04em | One per page |
| Section title (h2) | Plus Jakarta Sans 700 | `clamp(1.875rem, 3.8vw, 2.875rem)` / 1.1, tracking -0.018em | One per section |
| Heading (h3) | Plus Jakarta Sans 700 | 1.25rem / 1.3 | |
| Body | Plus Jakarta Sans 400 | 1.0625rem / 1.65 | Max 65ch |
| Small | Plus Jakarta Sans 400 | 0.875rem / 1.55 | |
| Label | Plus Jakarta Sans 600 | 0.875rem, sentence case, normal tracking | Eyebrows, field labels |
| Number | Plus Jakarta Sans 800 | `clamp(2.25rem, 4vw, 3rem)`, tabular figures | Result numbers in `accent` |

One family, loaded through `next/font/google` (`display: swap`, variable `--font-jakarta`, weights 400-800). No serif, no monospace.

**Why Plus Jakarta Sans** (anti-slop R-06: a typeface chosen for a reason, written down):
- Brand fit: designed in Indonesia by Tokotype for Jakarta's city identity, a real link to a Bandung-based engineer selling to local and international businesses.
- Audience: open, friendly letterforms read easily for non-technical business owners, matching the plain-language copy rule.
- Distinct from the AI default roster (Inter, Geist, Space Grotesk; Geist Mono, JetBrains Mono, Fira Code) and from the serif-display-on-dark look.

**Type rules**
- No uppercase labels with wide letter-spacing, no monospace used as a "technical" costume (anti-slop R-06).
- Hierarchy comes from weight and size, not from switching families.

### Space and layout

- 4px base. Common steps: 8, 12, 16, 24, 32, 48, 64, 96, 128.
- Container: max 72rem, side gutter 1.25rem (mobile) / 2rem (>= 768px).
- Section rhythm: `padding-block` 4.5rem mobile, 7rem desktop. Sections are separated by a `line` hairline, never by background color changes.
- 12-column grid on desktop. Section headers sit in the left columns; content starts beside or below them. Layout is **left-aligned**; nothing is centered except the poster art.
- Line length: body text max `65ch`.

### Shape and depth

- Radius: 2px for tags, 6px for buttons, 10px for cards and media.
- No shadows, no blur, no glass. Depth comes from `surface` steps and hairlines.

## Components (`components/ui/`)

| Component | Contract |
|---|---|
| `Section` | `id`, `eyebrow`, `title`, optional `intro`, children. Renders the hairline, the sentence-case eyebrow, one `h2`. |
| `Button` | `variant: primary \| secondary \| ghost`, `href`, `external`. Primary = accent background + `accent-fg` text. Min height 44px. |
| `Card` | Surface block with `line` border, 10px radius, 24-32px padding. Content-agnostic. |
| `Stat` | `value`, `label`, `context`. Label is the `dt` (read first); value shown on top in heavy accent tabular figures; context in `subtle`. |
| `Tag` | Small sentence-case label with `line` border; for stacks and categories. |

Rule: sections compose these; no one-off colors, radii, or font declarations inside sections.

## Rules

- **Do not:** purple/blue gradients, glassmorphism, three identical icon cards, emoji as icons, centered-everything layouts, decorative blobs, drop shadows.
- **Accent budget:** orange appears only on primary buttons, result numbers/headlines, focus rings, and the 3D pulses. Never on body text, borders, or decoration.
- One clear headline per section. Whitespace beats more content.
- Icons (lucide) are functional only (arrows, external link, chat), always `aria-hidden` next to a text label.

## Accessibility

- WCAG AA contrast for all text (see table).
- Visible focus: 2px `accent` outline, 3px offset, on every interactive element (`:focus-visible`).
- Semantic headings: one `h1` per page, one `h2` per section, `h3` inside.
- All images through `next/image` with meaningful `alt`; decorative art is `aria-hidden`.
- Tap targets >= 44 x 44px.
- Motion respects `prefers-reduced-motion`.

## Motion and 3D

- **Hero scene** (`components/hero/`): scattered blocks assemble into a pipeline (input queue, lead node, worker nodes) as the scene scrolls from 55% to 30% of the viewport height. Accent appears only on the pulses. Idle: slow drift plus pointer parallax (desktop only).
- Loading: the static poster (`HeroPoster`) is server-rendered; the scene chunk loads after `window.load` plus the visitor's first interaction (pointer, touch, scroll, key) and idle time, then cross-fades in. Headline and CTAs are HTML, never in the canvas.
- Fallbacks: reduced motion, no WebGL, `saveData`, <= 2 CPU cores or <= 2 GB device memory show the poster only. Small or touch screens get the lite scene (fewer blocks, no parallax).
- Rendering pauses when the canvas is offscreen or the tab is hidden. DPR capped at 1.5. Instanced meshes, no post-processing.
- Budget: 3D chunk < ~200 kB gzipped, homepage only. Only the three.js classes in use are registered (`extend`), not the whole namespace.
- CSS-only touches: pointer tilt on case study cards (mouse only, max 4 deg), depth reveal on stat numbers, scroll reveals on sections (`animation-timeline: view()`, shown immediately where unsupported). All transform/opacity only, all off under reduced motion.
