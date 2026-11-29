import { notFound } from "next/navigation";
import type { Metadata } from "next";
import Link from "next/link";
import Shell from "@/components/shell/Shell";
import SectionSpy from "@/components/shell/SectionSpy";
import BeforeAfter from "@/components/story/BeforeAfter";
import Decisions from "@/components/story/Decisions";
import Learned from "@/components/story/Learned";
import NextStory from "@/components/story/NextStory";
import Results from "@/components/story/Results";
import StoryDock from "@/components/story/StoryDock";
import StoryHero from "@/components/story/StoryHero";
import StoryRail from "@/components/story/StoryRail";
import { projects, storyCopy, storyParts, type Project } from "@/data/projects";
import { nextProject, storySections } from "@/lib/story";

export async function generateStaticParams() {
  return projects.map((project) => ({ slug: project.slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) return { title: storyCopy.notFoundTitle };

  const title = `${project.title}: ${project.resultHeadline}`;
  return {
    title,
    description: project.summary,
    alternates: { canonical: `/projects/${project.slug}` },
    openGraph: {
      title,
      description: project.summary,
      type: "article",
      url: `/projects/${project.slug}`,
    },
  };
}

/** A part of the story after the opening: its h2, an optional line under it, then its content. */
function Part({ id, title, sub, children }: { id: string; title: string; sub?: string; children: React.ReactNode }) {
  return (
    <section id={id} aria-labelledby={`${id}-title`} className="story-part">
      <div>
        <h2 id={`${id}-title`} className="type-title">
          {title}
        </h2>
        {sub ? <p className="story-sub">{sub}</p> : null}
      </div>
      {children}
    </section>
  );
}

// The steps in order, each with its plain sentence. Task 20 turns this into
// the step-through; without JavaScript the list is what the reader gets.
function Steps({ project }: { project: Project }) {
  return (
    <ol className="steps" data-story-steps>
      {project.showcase.steps.map((step) => (
        <li key={step.title}>
          <b>{step.title}</b>
          <p>{step.note}</p>
        </li>
      ))}
    </ol>
  );
}

export default async function ProjectPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const project = projects.find((p) => p.slug === slug);
  if (!project) notFound();

  const next = nextProject(project.slug);
  const t = project.technical;

  return (
    <Shell rail={<StoryRail project={project} />} dock={<StoryDock project={project} />}>
      <StoryHero project={project} next={next} />

      <Part id={storyParts.problem.id} title={storyParts.problem.label} sub={project.card.problem}>
        <BeforeAfter
          panes={[
            { label: storyCopy.problemBefore, children: <p>{project.problem}</p> },
            { label: storyCopy.problemBuilt, lit: true, children: <p>{project.solution}</p> },
          ]}
        />
      </Part>

      <Part id={storyParts.how.id} title={storyParts.how.label} sub={storyCopy.howSub}>
        <Steps project={project} />
        <div className="demo-foot">
          <ul className="facts">
            {t.stack.map((tool) => (
              <li key={tool}>{tool}</li>
            ))}
          </ul>
        </div>
        <p className="sim">{project.showcase.also}</p>
      </Part>

      <Part id={storyParts.results.id} title={storyParts.results.label} sub={project.card.result}>
        <Results project={project} />
      </Part>

      {t.decisions?.length ? (
        <Part id={storyParts.decisions.id} title={storyParts.decisions.label} sub={storyCopy.choicesSub}>
          <Decisions decisions={t.decisions} tradeOffs={t.tradeOffs} />
        </Part>
      ) : null}

      {t.lessons ? (
        <Part id={storyParts.lessons.id} title={storyParts.lessons.label}>
          <Learned lesson={t.lessons} nextSteps={t.nextSteps} />
        </Part>
      ) : null}

      {/* The end of the story: not in the menu, and no heading of its own. */}
      <section id="s-next" aria-label={storyCopy.nextStory} className="story-part">
        <NextStory next={next} />
        <div className="story-btns">
          <Link href={storyCopy.portfolioHref} className="story-btn">
            {storyCopy.backToPortfolio}
          </Link>
          <Link href={`/#demo-${project.slug}`} className="story-btn story-btn-main">
            {storyCopy.tryNamedDemo(project.showcase.tab)}
          </Link>
        </div>
      </section>

      <SectionSpy ids={storySections(project).map((part) => part.id)} />
    </Shell>
  );
}
