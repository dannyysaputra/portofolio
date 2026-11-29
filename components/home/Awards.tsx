import SectionHead from "@/components/ui/SectionHead";
import { awardsCopy, dotSeed } from "@/data/awards";
import { awards, certifications, type Award } from "@/data/profile";
import { sections } from "@/data/sections";
import DotField from "./DotField";

const SECTION_ID = "awards";
const head = sections.find((section) => section.id === SECTION_ID);

const issuedLine = (award: Award) => `${award.issuer}${awardsCopy.separator}${award.date}`;

/**
 * The award with a known field size gets the large card and the dot field:
 * one dot per team, the finalists lit. The other awards and the
 * certification are tiles under it.
 */
export default function Awards({ shape }: { shape: number }) {
  const feature = awards.find((award) => award.fieldSize && award.rank);
  const tiles = [...awards.filter((award) => award !== feature), ...certifications];

  return (
    <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-title`} data-cloud-shape={shape}>
      <SectionHead id={SECTION_ID} title={head?.title ?? "Awards"} sub={head?.sub} tryHint={head?.tryHint} />
      {feature?.fieldSize && feature.rank ? (
        <div className="award-feature" data-feature data-reveal>
          <div>
            <div className="award-result" data-result>
              {feature.big}
            </div>
            <h3 className="type-heading">{feature.title}</h3>
            <p>{issuedLine(feature)}</p>
            {feature.detail ? <p>{feature.detail}</p> : null}
          </div>
          <DotField total={feature.fieldSize} lit={feature.rank} seed={dotSeed} />
        </div>
      ) : null}
      <div className="wins">
        {tiles.map((award) => (
          <div key={award.title} className="win" data-win data-reveal>
            <div className="win-result" data-result>
              {award.big}
            </div>
            <h3>{award.title}</h3>
            <small className="type-small">{issuedLine(award)}</small>
            {award.detail ? <p className="type-small">{award.detail}</p> : null}
          </div>
        ))}
      </div>
    </section>
  );
}
