/** The words of the Awards section that are not an award's own: the dot field's caption, name and button. */
export const awardsCopy = {
  /** Between an award's issuer and its date. */
  separator: " · ",
  /** Under the dots. `lit` is how many are highlighted. */
  caption: (lit: number) => `One dot per team. The ${lit} lit ones made the final cut.`,
  /** What a screen reader says in place of the dots. */
  dotsLabel: (total: number, lit: number) => `${total} dots, one per team, with ${lit} highlighted`,
  replay: "Replay",
};

/** Starting number for the generator that picks the lit dots. The prototype's value. */
export const dotSeed = 11;
