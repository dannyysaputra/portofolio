import { profile } from "./profile";

/** One home-page section: its anchor id, its menu label, and the words in its head. */
export type SectionCopy = {
  id: string;
  label: string;
  title?: string;
  sub?: string;
  tryHint?: string;
};

/** The six sections of the home page, in page order. */
export const sections: SectionCopy[] = [
  { id: "about", label: "About" },
  {
    id: "projects",
    label: "Projects",
    title: "Projects",
    sub: "Trace a purchase from checkout to payout, or explore how I automate research and CV screening. Each demo runs on sample data.",
    tryHint: "Pick a project, change the input, and run it.",
  },
  {
    id: "experience",
    label: "Experience",
    title: "Experience",
    sub: "I started with hospital software in 2024. Today I work on payment systems and automation for education teams.",
    tryHint: "Drag the slider to move through time.",
  },
  {
    id: "skills",
    label: "Skills",
    title: "Skills",
    sub: "I use Node.js and Python for APIs and automation. Explore where I’ve used each tool.",
    tryHint: "Pick a skill to see the proof.",
  },
  {
    id: "awards",
    label: "Awards",
    title: "Awards",
    sub: "Three competition placements and one certification.",
    tryHint: "Replay how 650 teams narrow down to 13.",
  },
  {
    id: "contact",
    label: "Contact",
    title: "Contact",
    sub: `${profile.availability}.`,
  },
];

/** Accessible name of the side menu and of the bottom bar. */
export const sectionsNavLabel = "Sections";

export const skipLinkLabel = "Skip to content";

/** The page for an address that does not exist (app/not-found.tsx). */
export const notFoundCopy = {
  title: "Page not found",
  body: "There is nothing at this address. The projects, the stories and the rest are on the main page.",
  back: "Back to the portfolio",
};
