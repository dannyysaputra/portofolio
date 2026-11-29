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
    sub: "Five things I built. Each one runs here as a small sample, with the steps behind it shown as they happen.",
    tryHint: "Pick a project, change the input, and run it.",
  },
  {
    id: "experience",
    label: "Experience",
    title: "Experience",
    sub: "Four companies since October 2024, all started while I was still at university.",
    tryHint: "Drag the slider to move through time.",
  },
  {
    id: "skills",
    label: "Skills",
    title: "Skills",
    sub: "No star ratings. Every skill here points to a project or a job where I used it.",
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
