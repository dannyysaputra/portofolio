import Shell, { type NavItem } from "@/components/shell/Shell";
import Rail from "@/components/shell/Rail";
import Dock from "@/components/shell/Dock";
import SectionSpy from "@/components/shell/SectionSpy";
import SectionHead from "@/components/ui/SectionHead";
import { contactLinks } from "@/data/contact";
import { awards, certifications, experience, profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { sections } from "@/data/sections";
import { skillGroups } from "@/data/skills";

const counts: Record<string, number> = {
  projects: projects.length,
  experience: experience.length,
  skills: skillGroups.reduce((total, group) => total + group.skills.length, 0),
  awards: awards.length + certifications.length,
};

const railItems: NavItem[] = sections.map(({ id, label }) => ({ href: `#${id}`, label, count: counts[id] }));
/** The bottom bar has room for five; Contact is the one left out. */
const dockItems = railItems.slice(0, 5);

/*
 * Temporary: the sections hold only their heads until Tasks 6 to 18 fill them,
 * so each gets a floor to keep the page long enough to scroll through. Remove
 * it from a section when that section gets its content.
 */
const PLACEHOLDER_HEIGHT = "min-h-[60vh]";

export default function Home() {
  return (
    <Shell
      rail={
        <Rail items={railItems}>
          <ul className="type-small flex flex-col gap-1.5">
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
      {sections.map((section, index) => (
        <section
          key={section.id}
          id={section.id}
          aria-labelledby={`${section.id}-title`}
          data-cloud-shape={index}
          className={PLACEHOLDER_HEIGHT}
        >
          {section.title ? (
            <SectionHead id={section.id} title={section.title} sub={section.sub} tryHint={section.tryHint} />
          ) : (
            // Placeholder opener. Task 6 replaces it with the About section.
            <h1 id={`${section.id}-title`} className="type-display">
              {profile.name}
            </h1>
          )}
        </section>
      ))}
      <SectionSpy ids={sections.map((section) => section.id)} />
    </Shell>
  );
}
