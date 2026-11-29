// The visitor's first interaction can land before React has hydrated, when
// the deferred loader (lib/use-deferred-load.ts) is not listening yet. A tiny
// inline script in the root layout records it on `window`, and the loader
// reads that flag before it starts to listen. Not a client module: the layout
// (a server component) needs the script as a plain string.

/** What counts as an interaction, for the inline script and the loader alike. */
export const TRIGGERS = ["pointermove", "pointerdown", "touchstart", "wheel", "scroll", "keydown"] as const;

/** The `window` property the inline script sets to true. */
export const EARLY_INTERACTION_FLAG = "__earlyInteraction";

/** Runs in the page before any bundle: listens for the first trigger, sets the flag, stops listening. */
export const earlyInteractionScript = `(function(){var w=window,t=${JSON.stringify(TRIGGERS)};function f(){w[${JSON.stringify(
  EARLY_INTERACTION_FLAG,
)}]=true;t.forEach(function(e){w.removeEventListener(e,f,true)})}t.forEach(function(e){w.addEventListener(e,f,{passive:true,capture:true})})})();`;

/** True when the inline script saw an interaction. */
export function hadEarlyInteraction(): boolean {
  return (window as unknown as Record<string, unknown>)[EARLY_INTERACTION_FLAG] === true;
}
