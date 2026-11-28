import Image from "next/image";
import Button from "@/components/ui/Button";
import { about, countWords } from "@/data/about";
import { awards, experience, profile } from "@/data/profile";
import { projects } from "@/data/projects";
import { skillGroups } from "@/data/skills";
import Glance, { type GlanceTile } from "./Glance";
import Portrait from "./Portrait";

const skillCount = skillGroups.reduce((total, group) => total + group.skills.length, 0);
const currentJobs = experience.filter((job) => !job.end);
/** The award with a known field size: Hackfest, top 13 of 650. */
const hackfest = awards.find((award) => award.fieldSize !== undefined);
const [city, country] = profile.location.split(", ");
const { education } = profile;

const tiles: GlanceTile[] = [
  { value: String(projects.length), label: about.glance.projects, href: "#projects" },
  {
    value: String(experience.length),
    label: about.glance.companies(countWords[currentJobs.length] ?? String(currentJobs.length)),
    href: "#experience",
  },
  { value: String(skillCount), label: about.glance.skills, href: "#skills" },
  ...(hackfest?.fieldSize
    ? [{ value: hackfest.big, label: about.glance.hackfest(hackfest.fieldSize), href: "#awards" }]
    : []),
  { value: education.gpa, label: about.glance.gpa(education.gpaScale), href: "#experience" },
];

// The opener: who Danny is, his photo, and five numbers that each lead to the
// section behind them. It renders the section itself and holds the page's h1.
export default function About({ shape }: { shape: number }) {
  return (
    <section id="about" aria-labelledby="about-title" data-cloud-shape={shape} className="about">
      <div>
        <p className="about-hi">
          {about.greeting} <b>{profile.name}</b>
        </p>
        <h1 id="about-title" className="type-display">
          {about.headline} <em>{about.headlineAccent}</em>
        </h1>
        <p className="mt-3 max-w-[60ch] text-muted">{profile.intro}</p>
        <div className="mt-[22px] flex flex-wrap items-center gap-2.5">
          <Button href={about.primaryCta.href}>{about.primaryCta.label}</Button>
          <Button href={about.secondaryCta.href} variant="secondary">
            {about.secondaryCta.label}
          </Button>
        </div>
        <p className="type-small mt-5 max-w-[56ch] text-muted">
          <b className="font-semibold text-fg">{education.degree}</b>, {education.school} · {education.date} ·{" "}
          {about.gpaLabel} {education.gpa} / {education.gpaScale}
        </p>
      </div>
      <Portrait
        tags={{
          a: (
            <>
              {profile.role}
              <small>{currentJobs[0]?.company}</small>
            </>
          ),
          b: (
            <>
              {city}
              <small>{country}</small>
            </>
          ),
        }}
      >
        <Image
          src={profile.profileImageUrl}
          alt={about.portraitAlt}
          width={800}
          height={1000}
          sizes="(max-width: 900px) 250px, 400px"
          priority
          className="portrait-photo"
        />
      </Portrait>
      <Glance tiles={tiles} />
    </section>
  );
}
