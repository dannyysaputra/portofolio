import Image from "next/image";
import { about, proof } from "@/data/about";
import { profile } from "@/data/profile";
import Portrait from "./Portrait";

const icons = {
  pin: "M19 10c0 5-7 11-7 11S5 15 5 10a7 7 0 1 1 14 0ZM14.5 10a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0Z",
  play: "M8 5v14l11-7Z",
  download: "M12 3v12m-5-5 5 5 5-5M4 15v5h16v-5",
  email: "M3 5h18v14H3zM3 6l9 7 9-7",
  linkedin: "M3 8v13h4V8H3ZM3 4a2 2 0 1 0 4 0 2 2 0 1 0-4 0ZM11 21V8h3.5v2C17 6 21 8 21 12v9h-3.5v-7c0-3.7-3-3.7-3 0v7Z",
  github: "M9 22v-3c-4.5 1.5-4.5-2-6-2.5M15 22v-3.5q0-1.5-1-2.5c3.5-.5 7-1.7 7-7 0-1.5-.5-2.5-1.5-3.5.4-1 .4-2 .1-3.5Q18 2 16 3.5a14 14 0 0 0-8 0Q6 2 4.4 2c-.3 1.5-.3 2.5.1 3.5Q3 7 3 9c0 5.3 3.5 6.5 7 7q-1 1-1 2.5",
  money: "M3 8h18v12H3zM3 8V5l14-3v6m4 4h-6v4h6",
  automate: "M13 2 4 14h7l-1 8 10-12h-8z",
  events: "M12 3 2 8l10 5 10-5zM2 12l10 5 10-5M2 16l10 5 10-5",
  trophy: "M7 3h10v6a5 5 0 0 1-10 0zM7 5H3c0 5 2 7 5 7m9-7h4q0 7-5 7m-4 2v6m-5 1h10",
};

function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" aria-hidden="true"
      stroke="currentColor" fill={name === "play" ? "currentColor" : "none"}
      strokeWidth="1.65" strokeLinecap="round" strokeLinejoin="round">
      <path d={icons[name]} />
    </svg>
  );
}

export default function About({ shape }: { shape: number }) {
  return (
    <section id="about" aria-labelledby="about-title" data-cloud-shape={shape} className="about">
      <div className="intro">
        <div className="availability">
          <span>{about.status}</span>
          <span><Icon name="pin" />{about.location}</span>
        </div>
        <h1 id="about-title" className="type-display">
          {about.headline} <em>{about.headlineAccent}</em>
        </h1>
        <p>{profile.intro}</p>
        <div className="intro-actions">
          <a href={about.primaryCta.href}><Icon name="play" />{about.primaryCta.label}</a>
          <a href={about.secondaryCta.href} download><Icon name="download" />{about.secondaryCta.label}</a>
        </div>
        <div className="intro-social">
          <a href={profile.github} target="_blank" rel="noopener noreferrer"><Icon name="github" />{about.social.github}</a>
          <a href={profile.linkedin} target="_blank" rel="noopener noreferrer"><Icon name="linkedin" />{about.social.linkedin}</a>
          <a href={`mailto:${profile.email}`}><Icon name="email" />{about.social.email}</a>
        </div>
      </div>
      <Portrait>
        <svg className="orbit" viewBox="0 0 460 460" fill="none" aria-hidden="true">
          <defs>
            <clipPath id="portrait-window" clipPathUnits="objectBoundingBox">
              <circle cx=".5" cy=".53" r=".414" />
              <rect x=".25" width=".5" height=".5" />
            </clipPath>
            <clipPath id="photo-mask" clipPathUnits="objectBoundingBox">
              <path transform="scale(.0003125)" d="M540 3200 Q539 3120 576 3050 L755 2540 Q788 2215 874 2090 L985 2000 Q1050 1843 1115 1840 Q1180 1765 1371 1673 L1451 1608 L1537 1578 L1620 1451 L1624 1410 Q1566 1310 1559 1252 Q1500 1285 1464 1218 Q1410 1114 1446 1091 L1472 1091 Q1360 960 1360 733 Q1355 639 1440 568 Q1455 451 1583 431 Q1650 395 1762 452 Q1900 320 2024 427 Q2100 470 2163 605 Q2257 727 2200 913 Q2263 879 2266 980 Q2272 1187 2176 1152 L2156 1145 Q2152 1370 2074 1505 L2148 1565 L2156 1599 Q2350 1650 2431 1755 Q2563 1893 2582 2000 Q2619 2382 2501 2575 Q2494 2641 2543 2680 Q2504 2800 2534 2966 Q2507 3065 2543 3122 L2563 3200 Z" />
            </clipPath>
            <pattern id="dots" patternUnits="userSpaceOnUse" width="8" height="8">
              <circle cx="2" cy="2" r="1" fill="currentColor" />
            </pattern>
          </defs>
          <circle cx="230" cy="244" r="190" fill="currentColor" />
          <circle cx="230" cy="244" r="190" fill="url(#dots)" className="ink" opacity=".2" />
          <g stroke="currentColor">
            <circle cx="230" cy="244" r="208" opacity=".42" />
            <circle cx="230" cy="244" r="216" strokeDasharray="1 8" strokeWidth="3" opacity=".65"/>
            <ellipse cx="230" cy="244" rx="258" ry="106" transform="rotate(-28 230 244)" opacity=".65"/>
          </g>
          <path fill="currentColor" d="M70 44q0 27 25 27-25 0-25 27 0-27-25-27 25 0 25-27M424 312q0 17 16 17-16 0-16 17 0-17-16-17 16 0 16-17"/>
          <circle cx="405" cy="132" r="5" fill="currentColor"/>
        </svg>
        <div className="portrait-crop">
          <Image
            src={profile.profileImageUrl}
            alt={about.portraitAlt}
            width={960}
            height={960}
            sizes="(max-width: 700px) 300px, 560px"
            priority
            className="portrait-photo"
          />
        </div>
        <svg className="flourish" viewBox="0 0 212 103" aria-hidden="true" fill="none"
          stroke="currentColor" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round">
          <path d="M29 68 52 15M8 37C33 1 88-4 76 28 68 50 22 77 13 65 4 52 80 44 85 44M90 38c-5-8-27 15-21 18 6 3 19-16 21-19-8 23 6 11 17-5l-5 15c23-29 5 14 32-19l-6 13c22-27 4 10 24-10l6-7c-10 25 6 5 13-3-4 16-20 54-33 48-8-7 27-31 67-43M44 85q47-23 134-34"/>
        </svg>
      </Portrait>
      <div className="highlights" data-glance>
        {proof.map(({ icon, title, label, href }) => (
          <a key={title} href={href}>
            <Icon name={icon} />
            <span><b>{title}</b>{label}</span>
          </a>
        ))}
      </div>
    </section>
  );
}
