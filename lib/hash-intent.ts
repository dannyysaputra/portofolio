/**
 * What a link on the page can ask a section to do through the URL hash:
 * `#demo-<slug>` opens a project's demo, `#when-YYYY-MM` moves the timeline.
 */
export type Intent = { kind: "lab" } | { kind: "demo"; slug: string } | { kind: "month"; ym: string };

// Anchored at both ends with no `m` flag: the whole hash must match, line breaks included.
const DEMO = /^#demo-([a-z0-9-]{1,60})$/;
const MONTH = /^#when-([0-9]{4}-(?:0[1-9]|1[0-2]))$/;

/**
 * Reads `location.hash`. Anything that is not a well-formed intent is null,
 * so a mistyped or hostile hash is ignored instead of acted on. Whether the
 * slug or the month exists is for the section that handles it to decide.
 */
export function parseIntent(hash: string): Intent | null {
  if (hash === "#payout-lab") return { kind: "lab" };
  const demo = DEMO.exec(hash);
  if (demo) return { kind: "demo", slug: demo[1] };
  const month = MONTH.exec(hash);
  if (month) return { kind: "month", ym: month[1] };
  return null;
}
