import { agentCopy } from "@/data/engineering";
import SectionHead from "@/components/ui/SectionHead";
import { sections } from "@/data/sections";
import { skillGroups } from "@/data/skills";
import { resolveEvidence } from "@/lib/skills";
import SkillsExplorer, { type SkillGroupView } from "./SkillsExplorer";

const SECTION_ID = "skills";
const head = sections.find((section) => section.id === SECTION_ID);

/**
 * Every skill with the places it was used. Each proof is turned into its
 * name and link here, on the server; the browser only keeps which skill is
 * picked.
 */
export default function Skills({ shape }: { shape: number }) {
  const groups: SkillGroupView[] = skillGroups.map((group) => ({
    name: group.name,
    skills: group.skills.map((skill) => ({
      name: skill.name,
      evidence: skill.evidence.map((item) => ({ ...resolveEvidence(item.ref), text: item.text })),
    })),
  }));

  return (
    <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-title`} data-cloud-shape={shape}>
      <SectionHead id={SECTION_ID} title={head?.title ?? "Skills"} sub={head?.sub} tryHint={head?.tryHint} />
      <SkillsExplorer groups={groups} />
      <div className="build-note">
        <h3 className="type-heading">{agentCopy.title}</h3>
        <p>{agentCopy.body}</p>
        <a href="#payout-lab">{agentCopy.link}</a>
      </div>
    </section>
  );
}
