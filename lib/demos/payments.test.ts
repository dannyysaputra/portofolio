import { it, expect } from "vitest";
import { applyPurchase, emptyLedger, formatPrice, formatUsd, purchaseLines } from "./payments";
import { PRODUCTS } from "@/data/demo-samples";
const [monthly, yearly, pack] = PRODUCTS;

// The plan's tests, as written.

it("records a subscription purchase and pays out 70%", () => {
  const l = applyPurchase(emptyLedger(), monthly);
  expect([l.purchases, l.subs, l.paidOutCents]).toEqual([1, 1, 840]);
  expect(l.lines.map((x) => [x.text, x.amount])).toEqual([["Payout sent through Wise", "-$8.40"], ["Subscription started", "Active"], ["Purchase: Monthly subscription", "+$12.00"]]);
});
it("starts no subscription for a one-time purchase", () => {
  const l = applyPurchase(emptyLedger(), pack);
  expect([l.subs, l.paidOutCents, l.lines.length]).toEqual([0, 2100, 2]);
});
it("adds money without float drift and caps the list", () => {
  const l = [monthly, yearly, pack].reduce((acc, p) => applyPurchase(acc, p), emptyLedger());
  expect(formatUsd(l.paidOutCents)).toBe("$96.60");
  expect(l.lines).toHaveLength(7);
});

// Beyond the plan.

it("starts empty, and a fresh ledger is a new object every time", () => {
  expect(emptyLedger()).toEqual({ purchases: 0, subs: 0, paidOutCents: 0, lines: [] });
  expect(emptyLedger()).not.toBe(emptyLedger());
  expect(emptyLedger().lines).not.toBe(emptyLedger().lines);
});

it("never changes the ledger it is given", () => {
  const before = applyPurchase(emptyLedger(), monthly);
  const copy = structuredClone(before);
  applyPurchase(before, pack);
  expect(before).toEqual(copy);
});

it("marks each line as money in, money out or information", () => {
  expect(applyPurchase(emptyLedger(), monthly).lines.map((x) => x.kind)).toEqual(["out", "info", "in"]);
  expect(applyPurchase(emptyLedger(), pack).lines.map((x) => x.kind)).toEqual(["out", "in"]);
});

it("keeps the newest lines when it caps the list", () => {
  const l = [monthly, yearly, pack].reduce((acc, p) => applyPurchase(acc, p), emptyLedger());
  expect(l.lines.map((x) => x.text)).toEqual([
    "Payout sent through Wise",
    "Purchase: Lesson pack",
    "Payout sent through Wise",
    "Subscription started",
    "Purchase: Yearly subscription",
    "Payout sent through Wise",
    "Subscription started",
  ]);
  expect(l.lines.map((x) => x.amount).slice(0, 3)).toEqual(["-$21.00", "+$30.00", "-$67.20"]);
  expect([l.purchases, l.subs]).toEqual([3, 2]);
});

it("takes another payout share, and rounds half a cent to the nearest cent", () => {
  expect(applyPurchase(emptyLedger(), monthly, 50).paidOutCents).toBe(600);
  expect(applyPurchase(emptyLedger(), { name: "Odd", cents: 1001, subscription: false }, 50).paidOutCents).toBe(501);
  expect(applyPurchase(emptyLedger(), { name: "Odd", cents: 999, subscription: false }, 50).paidOutCents).toBe(500);
});

it("has the new lines of one purchase, newest first, which the ledger then shows on top", () => {
  expect(purchaseLines(monthly).map((x) => x.text)).toEqual(["Payout sent through Wise", "Subscription started", "Purchase: Monthly subscription"]);
  const l = applyPurchase(applyPurchase(emptyLedger(), monthly), pack);
  expect(l.lines.slice(0, 2)).toEqual(purchaseLines(pack));
});

it("writes dollars and cents with two decimals, and whole prices without", () => {
  expect(formatUsd(0)).toBe("$0.00");
  expect(formatUsd(5)).toBe("$0.05");
  expect(formatUsd(840)).toBe("$8.40");
  expect(formatUsd(123456)).toBe("$1234.56");
  expect(formatPrice(1200)).toBe("$12");
  expect(formatPrice(9600)).toBe("$96");
  expect(formatPrice(1250)).toBe("$12.50");
});
