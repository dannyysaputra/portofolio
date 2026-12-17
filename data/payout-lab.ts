export const labCopy = {
  labels: { ready: "Ready", unknown: "Unconfirmed", absent: "Safe to retry", paid: "Paid" },
  reference: (order: number, event: number) => `Lesson pack · Order ${String(order).padStart(3, "0")} · Event ${event}`,
  question: "Can the same order pay out twice?",
  intro: "My own reliability exercise using a fictional provider. It runs separately from the Studyo demo above.",
  deliveries: "Webhooks",
  requests: "Requests",
  transfers: "Payouts",
  send: "Send payout",
  loseResponse: "Lose response",
  loseRequest: "Lose request",
  replay: "Replay webhook",
  check: "Check provider",
  retry: "Retry",
  newOrder: "Buy the same item again",
  reset: "Reset",
  limit: "Waiting for confirmation delays recovery, but a blind retry could pay twice. This model assumes an authoritative provider check. A pending result would keep retries blocked.",
};

export const labMessage = {
  initial: "Choose a scenario for this order. Each webhook delivery carries the same event ID.",
  timeout: "No response. A timeout can hide a successful transfer. Check the original reference before retrying.",
  success: "Payout confirmed. Replay the webhook to check whether a duplicate delivery can trigger a second payout.",
  newOrder: "Same lesson pack, new order and event IDs. This purchase earns its own payout. Counts include all orders.",
  duplicate: "Duplicate event ignored. The original order keeps its status. No new transfer request was sent.",
  confirmed: "The provider confirmed the payout. Only the response was lost. No retry needed.",
  missing: "The provider confirmed the request never arrived. Retry with the same order reference.",
  retried: "Retry confirmed. Two requests, one transfer. The order reference stayed the same.",
};
