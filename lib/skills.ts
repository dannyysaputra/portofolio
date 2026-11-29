import { certifications, experience } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillsCopy, type EvidenceRef } from "@/data/skills";

/** A proof reference turned into what the panel shows: a kind, a name and where its link goes. */
export type Evidence = {
  kind: "Project" | "Job" | "Certification";
  name: string;
  href: string;
  cta: string;
};

/**
 * Resolves what a skill's proof points at. A project links to its demo, a job
 * to its last month on the timeline (its first month while it is still
 * running), and the certification to the Awards section. A reference to a
 * project or job that is not in the data throws, so a typo fails the build
 * instead of shipping a link that goes nowhere.
 */
export function resolveEvidence(ref: EvidenceRef): Evidence {
  if (ref.kind === "project") {
    const found = projects.find((project) => project.slug === ref.slug);
    if (!found) throw new Error(`Skill proof points at an unknown project: ${ref.slug}`);
    return { ...skillsCopy.project, name: found.title, href: `#demo-${found.slug}` };
  }
  if (ref.kind === "job") {
    const found = experience.find((job) => job.id === ref.id);
    if (!found) throw new Error(`Skill proof points at an unknown job: ${ref.id}`);
    return { ...skillsCopy.job, name: found.company, href: `#when-${found.end ?? found.start}` };
  }
  const certification = certifications[0];
  if (!certification?.issuer) throw new Error("Skill proof points at a certification, but none is listed");
  return { ...skillsCopy.cert, name: certification.issuer, href: "#awards" };
}
