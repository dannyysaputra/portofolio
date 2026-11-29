import { PAYOUT_SHARE_PERCENT, paymentsCopy, type Product } from "@/data/demo-samples";

/** One line of the admin screen's ledger: money in, money out, or information. */
export type LedgerLine = { kind: "in" | "out" | "info"; text: string; amount: string };

/** What the admin screen knows. Money is integer cents. Lines are newest first. */
export type Ledger = { purchases: number; subs: number; paidOutCents: number; lines: LedgerLine[] };

/** The ledger shows this many lines at most; older ones drop off the bottom. */
export const LEDGER_LINES = 7;

export function emptyLedger(): Ledger {
  return { purchases: 0, subs: 0, paidOutCents: 0, lines: [] };
}

/** "$8.40" for 840. No float arithmetic: the cents are split off as an integer. */
export function formatUsd(cents: number): string {
  return `$${Math.floor(cents / 100)}.${String(cents % 100).padStart(2, "0")}`;
}

/** A price as a shop writes it: "$12" when it is whole dollars, otherwise "$12.50". */
export function formatPrice(cents: number): string {
  return cents % 100 === 0 ? `$${cents / 100}` : formatUsd(cents);
}

/** The payout for a purchase: the share of its price, rounded to the nearest cent. */
export function payoutCents(product: Product, sharePercent = PAYOUT_SHARE_PERCENT): number {
  return Math.round((product.cents * sharePercent) / 100);
}

/** The lines one purchase adds to the ledger, newest first: the payout, the subscription if any, the purchase. */
export function purchaseLines(product: Product, sharePercent = PAYOUT_SHARE_PERCENT): LedgerLine[] {
  const { ledger } = paymentsCopy;
  const lines: LedgerLine[] = [
    { kind: "out", text: ledger.payout, amount: `-${formatUsd(payoutCents(product, sharePercent))}` },
  ];
  if (product.subscription) lines.push({ kind: "info", text: ledger.subscription, amount: ledger.active });
  lines.push({ kind: "in", text: ledger.purchase(product.name), amount: `+${formatUsd(product.cents)}` });
  return lines;
}

/** The ledger after one purchase. The ledger passed in is left as it was. */
export function applyPurchase(l: Ledger, product: Product, sharePercent = PAYOUT_SHARE_PERCENT): Ledger {
  return {
    purchases: l.purchases + 1,
    subs: l.subs + (product.subscription ? 1 : 0),
    paidOutCents: l.paidOutCents + payoutCents(product, sharePercent),
    lines: [...purchaseLines(product, sharePercent), ...l.lines].slice(0, LEDGER_LINES),
  };
}
