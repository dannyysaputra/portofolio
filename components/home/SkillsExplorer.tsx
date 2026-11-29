"use client";

import { useState, type CSSProperties } from "react";
import { skillsCopy } from "@/data/skills";
import type { Evidence } from "@/lib/skills";

export type SkillView = { name: string; evidence: (Evidence & { text: string })[] };
export type SkillGroupView = { name: string; skills: SkillView[] };

/**
 * The skill chips and the proof panel for the picked one. The panel is
 * rendered straight after the group that holds the picked skill, so on a
 * phone it opens under the chip that was tapped. On a desktop the stylesheet
 * lifts it into the right column; no script looks at the screen width.
 */
export default function SkillsExplorer({ groups }: { groups: SkillGroupView[] }) {
  const [picked, setPicked] = useState(groups[0]?.skills[0]?.name);

  const activeGroup = groups.find((group) => group.skills.some((skill) => skill.name === picked)) ?? groups[0];
  const active = activeGroup?.skills.find((skill) => skill.name === picked) ?? activeGroup?.skills[0];
  if (!activeGroup || !active) return null;

  return (
    <div className="skills" data-reveal style={{ "--skill-groups": groups.length } as CSSProperties}>
      {groups.flatMap((group) => {
        const groupNode = (
          <div key={group.name} className="skill-group" data-skill-group>
            <h3 className="type-small">{group.name}</h3>
            <div className="chips">
              {group.skills.map((skill) => (
                <button
                  key={skill.name}
                  type="button"
                  className="chip type-small"
                  aria-pressed={skill.name === active.name}
                  onClick={() => setPicked(skill.name)}
                >
                  {skill.name}
                  <span className="chip-count">{skill.evidence.length}</span>
                </button>
              ))}
            </div>
          </div>
        );
        if (group !== activeGroup) return [groupNode];
        return [
          groupNode,
          <div key="proof" className="proof" data-proof aria-live="polite">
            <h3>
              {skillsCopy.proofTitle} <em>{active.name}</em>
            </h3>
            <ul>
              {active.evidence.map((item) => (
                <li key={`${item.href} ${item.text}`}>
                  <small className="type-label">{item.kind}</small>
                  <b>{item.name}</b>
                  <p className="type-small">{item.text}</p>
                  <a className="proof-link type-small" href={item.href}>
                    {item.cta}
                  </a>
                </li>
              ))}
            </ul>
          </div>,
        ];
      })}
    </div>
  );
}
