import { it, expect } from "vitest";
import { parseIntent } from "./hash-intent";

it("reads demo and month intents and ignores everything else", () => {
  expect(parseIntent("#demo-kasep")).toEqual({ kind: "demo", slug: "kasep" });
  expect(parseIntent("#when-2025-12")).toEqual({ kind: "month", ym: "2025-12" });
  for (const bad of ["", "#projects", "#demo-", "#demo-<script>", "#when-2025-13", "#when-abcd-ef", "#when-9999-99"]) expect(parseIntent(bad)).toBeNull();
});

// Beyond the plan's test: the edges of each rule.
it("accepts every real month and nothing around it", () => {
  expect(parseIntent("#when-2024-01")).toEqual({ kind: "month", ym: "2024-01" });
  expect(parseIntent("#when-2026-10")).toEqual({ kind: "month", ym: "2026-10" });
  for (const bad of ["#when-2025-00", "#when-2025-1", "#when-25-12", "#when-2025-12-01", "#when-2025-12x", "#when-", "when-2025-12", "#WHEN-2025-12", " #when-2025-12", "#when-2025-12\n"]) {
    expect(parseIntent(bad), bad).toBeNull();
  }
});

it("accepts a slug of lower-case letters, digits and hyphens, up to 60 characters", () => {
  expect(parseIntent("#demo-subscription-payments-payouts")).toEqual({ kind: "demo", slug: "subscription-payments-payouts" });
  expect(parseIntent(`#demo-${"a".repeat(60)}`)).toEqual({ kind: "demo", slug: "a".repeat(60) });
  for (const bad of [`#demo-${"a".repeat(61)}`, "#demo-Kasep", "#demo-ka sep", "#demo-kasep/", "#demo-kasep?x=1", "#demo-kasep%20", "demo-kasep", "#demo-kasep\n", "#story-kasep"]) {
    expect(parseIntent(bad), bad).toBeNull();
  }
});
