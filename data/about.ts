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
  /** Labels under the four numbers. The numbers themselves are computed from the data. */
  glance: {
    projects: "projects you can try",
    companies: "companies worked with",
    skills: "skills, each tied to real work",
    hackfest: (fieldSize: number) => `of ${fieldSize}+ teams at Hackfest`,
  },
};
