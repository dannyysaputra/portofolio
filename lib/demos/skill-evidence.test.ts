import { expect, it } from "vitest";
import { examples } from "@/data/skill-examples";
import { evaluateSkill } from "./skill-evidence";

it("computes matches against the labels, including mistakes in both directions", () => {
  expect(Object.values(examples).flat()).toHaveLength(30);
  const sql = evaluateSkill("SQL", examples.SQL);
  expect(sql.keyword).toEqual({ correct: 4, predicted: 8, supported: 4 });
  expect(sql.action).toEqual({ correct: 3, predicted: 4, supported: 4 });
  expect(sql.evidence.find((row) => row.text.includes("without"))).toMatchObject({ label: "missing", action: true });
  expect(sql.evidence.find((row) => row.text.includes("NoSQL"))?.mentioned).toBe(false);
  expect(sql.evidence.find((row) => row.text.includes("Tuned"))).toMatchObject({ label: "supported", action: false });
});
