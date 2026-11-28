/** The words of the About section, the opener of the home page. */
export const about = {
  /** Followed by the full name. */
  greeting: "Hi, I'm",
  /** The page's one h1. The accent part is shown in brass. */
  headline: "I build whole products.",
  headlineAccent: "Try one.",
  primaryCta: { label: "Try my projects", href: "#projects" },
  secondaryCta: { label: "Get in touch", href: "#contact" },
  portraitAlt: "Portrait of Danny Suggi Saputra",
  gpaLabel: "GPA",
  /** Labels under the five numbers. The numbers themselves are computed from the data. */
  glance: {
    projects: "projects you can try",
    /** `current` is how many jobs are still running, as a word. */
    companies: (current: string) => `companies, ${current} of them right now`,
    skills: "skills, each tied to real work",
    hackfest: (fieldSize: number) => `of ${fieldSize}+ teams at Hackfest`,
    gpa: (scale: string) => `GPA out of ${scale}`,
  },
};

/** Small counts spelled out, for sentences such as "two of them right now". */
export const countWords = ["none", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine"];
