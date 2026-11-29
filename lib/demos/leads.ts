import { leadsCopy } from "@/data/demo-samples";

/** What the person reviewing a brief decided: contact the company, or skip it. */
export type Decision = "yes" | "no";

/**
 * How far the review of `total` briefs has got. `decisions` is keyed by the
 * brief's place in the list; a decision taken back is `undefined` and does
 * not count, and neither does a key outside the list. Done once every brief
 * has a decision, so never with no briefs at all.
 */
export function reviewStatus(
  decisions: Record<number, Decision | undefined>,
  total: number,
): { done: boolean; text: string } {
  let contact = 0;
  let skipped = 0;
  for (let i = 0; i < total; i++) {
    if (decisions[i] === "yes") contact++;
    else if (decisions[i] === "no") skipped++;
  }
  const reviewed = contact + skipped;
  if (total > 0 && reviewed === total) {
    return { done: true, text: leadsCopy.allReviewed(total, contact, skipped) };
  }
  return { done: false, text: leadsCopy.reviewed(reviewed, total) };
}
