export const agentCopy = {
  title: "How I work with coding agents",
  body: "I use Claude, Codex and Herdr in my development workflow. For the payout exercise, I used a simple rule to check the code. One order should pay out once, even if the webhook arrives three times. The tests cover duplicate events, missing requests and lost responses.",
  link: "Try the payout exercise ↑",
};

export const engineeringCopy = {
  outcome: (label: string, mentioned: boolean, action: boolean) =>
    `${label} · keyword ${mentioned ? "yes" : "no"} · verb rule ${action ? "yes" : "no"}`,
  screeningTitle: "Does mentioning a skill prove experience?",
  screeningExample: "“Recruited Python engineers” contains Python, but gives no evidence of writing code. I compared two rules on 30 synthetic CV snippets. The first looks for the skill as a whole word. The second also requires the sentence to start with built, maintained, wrote, optimized or deployed.",
  screeningScope: "I counted only explicit hands-on experience as supported. These examples illustrate how to test extraction. They do not measure the production model or predict who should be hired.",
  metrics: "Precision · Recall",
  skill: "Skill",
  keyword: "Keyword",
  withVerb: "With verb",
  definitions: "Precision shows how many matches were supported. Recall shows how many supported examples the rule found.",
  errorAnalysis: "The verb check misses “Tuned SQL queries” and accepts “Built a dashboard without writing SQL.” I’d return the original sentence for review and test negations on fresh examples before expanding the rule.",
  inspect: "Inspect the examples and labels",
  leadsTitle: "Why the pipeline stops at a brief",
  leadsBody: "A fixed format makes companies easier to compare. It can also hide gaps in the source material. A company may list a service on its site without saying whether it needs a supplier. I leave that judgment and the decision to reach out with the reviewer.",
  paymentTitle: "What happens if the same event arrives twice?",
  paymentExample: "I built a separate exercise with fictional orders. In the SQL example, each order can produce one payout instruction. A second purchase of the same lesson pack has its own order ID, so it can be paid. Four deliveries produce two instructions.",
  paymentLimit: "The database constraint only protects the local record. If a provider accepts a transfer and the response gets lost, I need to check the original reference before deciding whether to retry.",
  tryLab: "Simulate a timeout ↗",
  downloadSql: "Download SQLite example ↓",
};
