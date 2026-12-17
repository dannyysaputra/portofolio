import { readFileSync } from "node:fs";
import { DatabaseSync } from "node:sqlite";
import { expect, it } from "vitest";

it("runs the downloadable SQLite example and records one instruction per order", () => {
  const db = new DatabaseSync(":memory:");
  try {
    db.exec(readFileSync("public/payout-example.sql", "utf8"));
    const read = db.prepare("SELECT * FROM payout_instructions ORDER BY order_id");
    expect(read.all()).toEqual([
      { order_id: "ord_042", event_id: "evt_817", product_id: "lesson_pack" },
      { order_id: "ord_043", event_id: "evt_818", product_id: "lesson_pack" },
    ]);
    // Even a different order cannot reuse an accepted event.
    const insert = db.prepare("INSERT INTO payout_instructions VALUES (?, ?, ?) ON CONFLICT DO NOTHING");
    expect(insert.run("ord_044", "evt_817", "lesson_pack").changes).toBe(0);
  } finally {
    db.close();
  }
});
