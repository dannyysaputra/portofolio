-- Portfolio exercise only. Run in a fresh SQLite database.
-- One payout per order, one trusted event ID per delivery stream.
-- This records an instruction. Sending money requires a separate worker.
BEGIN;
CREATE TEMP TABLE payout_instructions (
  order_id   TEXT PRIMARY KEY NOT NULL,
  event_id   TEXT UNIQUE NOT NULL,
  product_id TEXT NOT NULL
);

INSERT INTO payout_instructions (order_id, event_id, product_id)
VALUES
  ('ord_042', 'evt_817', 'lesson_pack'),
  ('ord_042', 'evt_817', 'lesson_pack'), -- replay
  ('ord_042', 'evt_820', 'lesson_pack'), -- another event for the same order
  ('ord_043', 'evt_818', 'lesson_pack')  -- legitimate repeat purchase
ON CONFLICT DO NOTHING;
COMMIT;

-- Expected output contains ord_042 and ord_043, one row each.
SELECT order_id, event_id, product_id
FROM payout_instructions
ORDER BY order_id;
