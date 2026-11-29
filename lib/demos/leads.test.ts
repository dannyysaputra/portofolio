import { it, expect } from "vitest";
import { reviewStatus } from "./leads";

// The plan's test.

it("counts the briefs reviewed, and says who to contact once every brief has a decision", () => {
  expect(reviewStatus({}, 5)).toEqual({ done: false, text: "0 of 5 reviewed." });
  expect(reviewStatus({ 0: "yes", 1: "yes", 2: "no", 3: "no", 4: "no" }, 5)).toEqual({
    done: true,
    text: "All 5 reviewed: 2 to contact, 3 skipped.",
  });
});

it("does not count a decision that was taken back", () => {
  expect(reviewStatus({ 0: "yes", 1: undefined, 2: "no" }, 3)).toEqual({ done: false, text: "2 of 3 reviewed." });
  expect(reviewStatus({ 0: undefined, 1: undefined }, 2)).toEqual({ done: false, text: "0 of 2 reviewed." });
});

// Beyond the plan.

it("counts each brief once, whatever order the decisions came in", () => {
  expect(reviewStatus({ 4: "no", 0: "yes" }, 5)).toEqual({ done: false, text: "2 of 5 reviewed." });
  expect(reviewStatus({ 2: "yes", 0: "no", 1: "yes" }, 3)).toEqual({ done: true, text: "All 3 reviewed: 2 to contact, 1 skipped." });
});

it("ignores a decision about a brief that is not in the list", () => {
  expect(reviewStatus({ 0: "yes", 7: "no", [-1]: "yes" }, 2)).toEqual({ done: false, text: "1 of 2 reviewed." });
});

it("is done with one brief, and when every brief is contacted or every brief skipped", () => {
  expect(reviewStatus({ 0: "no" }, 1)).toEqual({ done: true, text: "All 1 reviewed: 0 to contact, 1 skipped." });
  expect(reviewStatus({ 0: "yes", 1: "yes" }, 2)).toEqual({ done: true, text: "All 2 reviewed: 2 to contact, 0 skipped." });
});

it("is never done with no briefs to review", () => {
  expect(reviewStatus({}, 0)).toEqual({ done: false, text: "0 of 0 reviewed." });
});
