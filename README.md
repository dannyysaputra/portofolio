# Danny Suggi Saputra - playable portfolio

Danny Suggi Saputra is a backend engineer based in Bandung, Indonesia. This portfolio focuses on payment systems and AI automation.

- **About** includes the portrait, hiring preferences, CV download and direct links to project evidence.
- **Projects**: five projects you can try in the browser. Each demo runs on sample data and says so in its simulation line.
- **Experience**: a work timeline you can drag through by month.
- **Skills**: 23 skills, each backed by proof that points at a demo, a job or a certification.
- **Awards** and **Contact**.
- **Stories**: one page per project at `/projects/<slug>`.
- **3D backdrop**: a point cloud that reshapes on scroll. It loads only after the first interaction and never under reduced motion, save-data, weak devices or missing WebGL. The site is complete without it.

Built with Next.js 16 (App Router), React 19, TypeScript, Tailwind v4 and plain three.js. Deployed on Vercel from `master`.

The build plan, with the decisions behind it: [docs/superpowers/plans/2026-11-28-playable-portfolio-plan.md](docs/superpowers/plans/2026-11-28-playable-portfolio-plan.md). The approved prototype it was ported from: `docs/superpowers/specs/2026-11-28-playable-portfolio-prototype.html`. Visual rules: [DESIGN.md](DESIGN.md).

## Engineering examples

The homepage opens with the payment demo. The [payout exercise](components/demos/payments/PayoutLab.tsx) at `/#payout-lab` uses fictional orders. It models one confirmed payout per order, even after duplicate notifications or a lost response. The [SQL example](public/payout-example.sql) runs in a fresh SQLite database. It enforces unique orders and events locally. The separate simulated provider check illustrates the boundary of that guarantee.

The screening story at `/projects/ai-screening-service#s-results` compares two text rules against 30 hand-labelled synthetic snippets. [The examples](data/skill-examples.ts) and [the scoring logic](lib/demos/skill-evidence.ts) are available for review. The results apply only to these fixtures.

## Scripts

Use Node.js 22.13 or later in the 22.x series for the built-in SQLite test. Run `npm ci` to install dependencies.

| Command | What it does |
|---|---|
| `npm run dev` | Development server on http://localhost:3000 |
| `npm run build` | Production build |
| `npm run start` | Serve the production build |
| `npm run lint` | ESLint |
| `npm run typecheck` | `tsc --noEmit` |
| `npm run test` | Unit tests (Vitest): the rules in `lib/` and the data guards in `data/data.test.ts` |
| `npm run test:e2e` | Browser tests (Playwright, Chromium). Starts its own server on port 3100; make sure nothing else is listening there |
| `npm run verify` | All of the above in order: lint, typecheck, unit tests, build, e2e. Run it before every commit |

The first e2e run needs a browser: `npx playwright install chromium`.

## Folder map

```
app/
  layout.tsx                  fonts, metadata, skip link, ProgressBar, Backdrop, ClickTracker
  page.tsx                    home: Shell + six sections; rebuilt daily
  globals.css                 tokens (@theme), type classes, primitives, motion
  opengraph-image.tsx         the generated social image
  projects/[slug]/page.tsx    story page, one per project
components/
  shell/     Shell, Rail (masthead), Dock (bottom bar), SectionSpy, ProgressBar
  home/      About, Portrait, Glance, Projects, Experience, ExperienceTimeline,
             Skills, SkillsExplorer, Awards, DotField, Contact
  demos/     ProjectTabs, DemoFrame, Steps, StoryTeaser, useStepRunner, registry
             kasep/ arabicara/ screening/ leads/ payments/   (one demo each)
  story/     StoryRail, StoryHero, Poster, BeforeAfter, StoryFlow, Results,
             Decisions, Learned, EngineeringNote, NextStory, StoryDock
  backdrop/  Backdrop (the loader), CloudCanvas (three.js)
  ui/        Button, Tilt, CopyEmailButton, SectionHead, TryHint
  analytics/ ClickTracker
lib/         pure rules with a test beside each one
  timeline.ts  hash-intent.ts  use-intent.ts  skills.ts  story.ts  reading-time.ts
  dots.ts  track.ts  can-render-3d.ts  use-deferred-load.ts
  demos/     runner.ts kasep.ts arabicara.ts screening.ts leads.ts payments.ts
             payout-lab.ts skill-evidence.ts
  cloud/     shapes.ts placement.ts
data/        every fact and every visible string
  profile.ts       name, contact details, jobs, awards, certification
  projects.ts      the five projects: card, story and demo copy
  skills.ts        skill groups and the proof behind each skill
  demo-samples.ts  the sample data each demo runs on
  about.ts  awards.ts  contact.ts  experience.ts  sections.ts   section copy
  engineering.ts   technical notes and agent workflow
  payout-lab.ts    simulator copy
  skill-examples.ts synthetic evidence labels
  data.test.ts     guards on the data
e2e/         fixtures.ts + one Playwright spec per area
public/      CV, SQLite example, portrait, Kasep screenshot, project placeholder art
```

Rules of the codebase:

- No visible string is written inside a component. It lives in `data/`.
- Anything that can be wrong (dates, scoring, money, 3D placement) is a pure function in `lib/` with a unit test. Money is integer cents.
- Colours, type and radii come only from the tokens in `app/globals.css`. `e2e/tokens.spec.ts` fails on a colour written anywhere else in the stylesheet.

## How to

### Add a project

1. Add an entry to `projects` in `data/projects.ts`. The array sets story navigation order. The homepage reverses it through `featuredProjects` to lead with recent work. The `Project` type at the top of the file lists every field; `showcase` holds the demo copy and must include `sim`, the line that says the demo is a simulation.
2. Put its image in `public/` (or `public/case-studies/`) and point `imageUrl` at it. Set `imageIsPlaceholder: true` until there is a real screenshot.
3. Build the demo in `components/demos/<name>/`, taking `{ project }` as its only prop. Put its logic in `lib/demos/<name>.ts` with a test beside it, and its sample data in `data/demo-samples.ts`. Use `useStepRunner` for timed steps, so a run is cancelled when the visitor changes an input or leaves.
4. Register the demo by slug in `components/demos/registry.ts`. Every project needs an entry there, or its tab has nothing to show. Load it with `next/dynamic` unless it is the first tab.
5. The story page at `/projects/<slug>` is generated from the same entry; nothing else to add.
6. Update the guards that pin the project list: `data/data.test.ts` (story order and the step counts) and the `SLUGS` lists at the top of `e2e/projects.spec.ts` and `e2e/story-page.spec.ts`.

### Add a skill with proof

1. Add `{ name, evidence }` to a group in `skillGroups` in `data/skills.ts`.
2. Each piece of evidence is one of the helpers at the top of that file: `project(slug, text)` opens that project's demo, `job(id, text)` moves the timeline to that job, `cert(text)` links to the certification in Awards. Use the slug constants (`KASEP`, `LEADS`, ...) and an `id` from `experience` in `data/profile.ts`.
3. `data/data.test.ts` checks that every proof points at a real project or job, and pins the count (23). Update the count when you add one.

### Change demo sample data

1. Edit `data/demo-samples.ts`: recipes and ingredients (Kasep), words (Arabicara), requirements and CVs (AI Screening), companies (lead discovery), products and `PAYOUT_SHARE_PERCENT` (payments). Prices are integer cents.
2. Keep it plainly sample data. No real client names; each demo's simulation line says the data is a sample.
3. Run `npm run test`. `data/data.test.ts` pins the sample counts and checks that recipes only use ingredients that exist and that prices are whole cents. The demo specs in `e2e/demo-*.spec.ts` assert specific results (matches, scores, totals), so expect to update them with the data.
