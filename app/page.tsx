import Shell, { type NavItem } from "@/components/shell/Shell";
import Rail from "@/components/shell/Rail";
import Dock from "@/components/shell/Dock";
import SectionSpy from "@/components/shell/SectionSpy";
import About from "@/components/home/About";
import Awards from "@/components/home/Awards";
import Contact from "@/components/home/Contact";
import Experience from "@/components/home/Experience";
import Projects from "@/components/home/Projects";
import Skills from "@/components/home/Skills";
import { sections } from "@/data/sections";
import { currentYm } from "@/lib/timeline";

/** Rebuilt once a day, so "now" on the timeline is never more than a day old. */
export const revalidate = 86400;

const items: NavItem[] = sections.map(({ id, label }) => ({ href: `#${id}`, label }));
const dockItems = items.slice(0, 5);

/** Everything after About, which has its own component and no section head. */
const restSections = sections.slice(1);

export default function Home() {
  // The month in Jakarta when this page was built, not the visitor's clock.
  const nowYm = currentYm();

  return (
    <Shell rail={<Rail items={items} />} dock={<Dock items={dockItems} />}>
      <About shape={0} />
      {restSections.map((section, index) => {
        const shape = index + 1;
        switch (section.id) {
          case "projects":
            return <Projects key={section.id} shape={shape} />;
          case "experience":
            return <Experience key={section.id} shape={shape} nowYm={nowYm} />;
          case "skills":
            return <Skills key={section.id} shape={shape} />;
          case "awards":
            return <Awards key={section.id} shape={shape} />;
          case "contact":
            return <Contact key={section.id} shape={shape} />;
          default:
            // A section added to the data without a component is a mistake to fix, not to hide.
            throw new Error(`No component for the section "${section.id}".`);
        }
      })}
      <SectionSpy ids={sections.map((section) => section.id)} />
    </Shell>
  );
}
