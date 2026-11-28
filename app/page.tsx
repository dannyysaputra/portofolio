import Shell, { type NavItem } from "@/components/shell/Shell";
import Rail from "@/components/shell/Rail";
import Dock from "@/components/shell/Dock";
import SectionSpy from "@/components/shell/SectionSpy";
import About from "@/components/home/About";
import Awards from "@/components/home/Awards";
import Contact from "@/components/home/Contact";
import Experience from "@/components/home/Experience";
import Skills from "@/components/home/Skills";
import SectionHead from "@/components/ui/SectionHead";
import { contactLinks } from "@/data/contact";
import { awards, certifications, experience } from "@/data/profile";
import { projects } from "@/data/projects";
import { sections } from "@/data/sections";
import { skillGroups } from "@/data/skills";
import { currentYm } from "@/lib/timeline";

/** Rebuilt once a day, so "now" on the timeline is never more than a day old. */
export const revalidate = 86400;

const counts: Record<string, number> = {
  projects: projects.length,
  experience: experience.length,
  skills: skillGroups.reduce((total, group) => total + group.skills.length, 0),
  awards: awards.length + certifications.length,
};

const railItems: NavItem[] = sections.map(({ id, label }) => ({ href: `#${id}`, label, count: counts[id] }));
/** The bottom bar has room for five; Contact is the one left out. */
const dockItems = railItems.slice(0, 5);

/** Everything after About, which has its own component and no section head. */
const restSections = sections.slice(1);

/*
 * Temporary: the sections hold only their heads until Tasks 7 to 18 fill them,
 * so each gets a floor to keep the page long enough to scroll through. Remove
 * it from a section when that section gets its content.
 */
const PLACEHOLDER_HEIGHT = "min-h-[60vh]";

export default function Home() {
  // The month in Jakarta when this page was built, not the visitor's clock.
  const nowYm = currentYm();

  return (
    <Shell
      rail={
        <Rail items={railItems}>
          <ul className="rail-links type-small flex flex-col gap-1.5">
            {contactLinks.map((link) => (
              <li key={link.label}>
                <a
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-muted underline-offset-4 hover:text-fg hover:underline"
                >
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </Rail>
      }
      dock={<Dock items={dockItems} />}
    >
      <About shape={0} />
      {restSections.map((section, index) =>
        section.id === "experience" ? (
          <Experience key={section.id} shape={index + 1} nowYm={nowYm} />
        ) : section.id === "skills" ? (
          <Skills key={section.id} shape={index + 1} />
        ) : section.id === "awards" ? (
          <Awards key={section.id} shape={index + 1} />
        ) : section.id === "contact" ? (
          <Contact key={section.id} shape={index + 1} />
        ) : (
          <section
            key={section.id}
            id={section.id}
            aria-labelledby={`${section.id}-title`}
            data-cloud-shape={index + 1}
            className={PLACEHOLDER_HEIGHT}
          >
            <SectionHead id={section.id} title={section.title ?? section.label} sub={section.sub} tryHint={section.tryHint} />
          </section>
        ),
      )}
      <SectionSpy ids={sections.map((section) => section.id)} />
    </Shell>
  );
}
