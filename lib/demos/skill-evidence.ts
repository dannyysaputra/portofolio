import type { Example } from "@/data/skill-examples";

export function evaluateSkill(skill: string, rows: Example[]) {
  const keyword = new RegExp(`\\b${skill}\\b`, "i");
  const evidence = rows.map(([text, label]) => ({
    text, label,
    mentioned: keyword.test(text),
    action: keyword.test(text) && /^(built|maintained|wrote|optimized|deployed)\b/i.test(text),
  }));
  function score(rule: "mentioned" | "action") {
    const matches = evidence.filter((row) => row[rule]);
    const positives = evidence.filter((row) => row.label === "supported");
    const correct = matches.filter((row) => row.label === "supported").length;
    return { correct, predicted: matches.length, supported: positives.length };
  }
  return { evidence, keyword: score("mentioned"), action: score("action") };
}
