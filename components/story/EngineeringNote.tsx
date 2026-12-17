import { engineeringCopy as copy } from "@/data/engineering";
import { examples } from "@/data/skill-examples";
import Link from "next/link";
import { evaluateSkill } from "@/lib/demos/skill-evidence";

const reports = Object.entries(examples).map(([skill, rows]) => ({ skill, ...evaluateSkill(skill, rows) }));

function counts(score: (typeof reports)[number]["action"]) {
  return `${score.correct}/${score.predicted} · ${score.correct}/${score.supported}`;
}

function ScreeningExercise() {
  return (
    <div className="build-note">
      <h3 className="type-heading">{copy.screeningTitle}</h3>
      <p>{copy.screeningExample}</p>
      <p>{copy.screeningScope}</p>
      <table className="evidence-table type-small">
        <caption>{copy.metrics}</caption>
        <thead><tr><th scope="col">{copy.skill}</th><th scope="col">{copy.keyword}</th><th scope="col">{copy.withVerb}</th></tr></thead>
        <tbody>
          {reports.map((row) => (
            <tr key={row.skill}>
              <th scope="row">{row.skill}</th>
              <td>{counts(row.keyword)}</td>
              <td>{counts(row.action)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="type-small">{copy.definitions}</p>
      <p>{copy.errorAnalysis}</p>
      <details className="sample-review type-small">
        <summary>{copy.inspect}</summary>
        {reports.map(({ skill, evidence }) => (
          <div key={skill}>
            <h4>{skill}</h4>
            <ol>
              {evidence.map((item) => (
                <li key={item.text}>
                  {item.text}
                  <span>{copy.outcome(item.label, item.mentioned, item.action)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </details>
    </div>
  );
}

export default function EngineeringNote({ slug }: { slug: string }) {
  switch (slug) {
    case "ai-screening-service":
      return <ScreeningExercise />;
    case "lead-discovery-automation":
      return (
        <div className="build-note">
          <h3 className="type-heading">{copy.leadsTitle}</h3>
          <p>{copy.leadsBody}</p>
        </div>
      );
    case "subscription-payments-payouts":
      return (
        <div className="build-note">
          <h3 className="type-heading">{copy.paymentTitle}</h3>
          <p>{copy.paymentExample}</p>
          <p>{copy.paymentLimit}</p>
          <div className="flex flex-wrap gap-x-6">
            <Link href="/#payout-lab">{copy.tryLab}</Link>
            <a href="/payout-example.sql" download>{copy.downloadSql}</a>
          </div>
        </div>
      );
    default:
      return null;
  }
}
