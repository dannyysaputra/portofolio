import { expect, it } from "vitest";
import { initialLab, payoutLab, type Scenario } from "./payout-lab";

it.each(["success", "lost-response", "lost-request"] as Scenario[])(
  "keeps one transfer per order through repeated deliveries and retries (%s)",
  (scenario) => {
    const sent = payoutLab(initialLab, { type: "send", scenario });
    expect(sent.status).toBe(scenario === "success" ? "paid" : "unknown");
    expect(payoutLab(sent, { type: "retry" })).toBe(sent);
    const replayed = payoutLab(payoutLab(sent, { type: "replay" }), { type: "replay" });
    expect(replayed).toMatchObject({ deliveries: 3, requests: 1, status: sent.status });
    const checked = payoutLab(replayed, { type: "check" });
    expect(checked.status).toBe(scenario === "lost-request" ? "absent" : "paid");
    const done = payoutLab(checked, { type: "retry" });
    expect(done).toMatchObject({ requests: scenario === "lost-request" ? 2 : 1, status: "paid", providerTransfers: 1 });
    expect(payoutLab(done, { type: "retry" })).toBe(done);
    expect(payoutLab(done, { type: "send", scenario })).toBe(done);
    expect(payoutLab(done, { type: "reset" })).toEqual(initialLab);
  },
);

it("distinguishes a replay from another purchase of the same item", () => {
  const first = payoutLab(initialLab, { type: "send", scenario: "success" });
  const duplicate = payoutLab(first, { type: "replay" });
  const next = payoutLab(duplicate, { type: "new-order" });
  expect(duplicate).toMatchObject({ orderNumber: 42, eventNumber: 817, providerTransfers: 1 });
  expect(next).toMatchObject({ orderNumber: 43, eventNumber: 818, deliveries: 3, requests: 2, providerTransfers: 2 });
  expect(payoutLab(next, { type: "replay" }).providerTransfers).toBe(2);
});
