import { storyCopy } from "@/data/projects";
import BeforeAfter, { DotList, type Pane } from "./BeforeAfter";

// What was chosen, lit, beside what each choice cost. A project with
// decisions but no trade-offs shows the one pane.
export default function Decisions({ decisions, tradeOffs }: { decisions: string[]; tradeOffs?: string[] }) {
  const chose: Pane = { label: storyCopy.chose, lit: true, children: <DotList items={decisions} /> };
  const panes: [Pane, Pane] | [Pane] = tradeOffs?.length
    ? [chose, { label: storyCopy.cost, children: <DotList items={tradeOffs} /> }]
    : [chose];
  return <BeforeAfter panes={panes} />;
}
