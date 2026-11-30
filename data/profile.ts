export const profile = {
  name: "Danny Suggi Saputra",
  displayName: "Danny",
  role: "Product Engineer",
  /** The line under the name in the side menu. */
  tagline: "Product engineer, Bandung",
  email: "dannysaputra3003@gmail.com",
  github: "https://github.com/dannyysaputra",
  linkedin: "https://linkedin.com/in/dannyysaputra",
  location: "Bandung, Indonesia",
  siteUrl: "https://portofolio-danny.vercel.app",
  profileImageUrl: "/IMG_9498.jpg",
  intro:
    "I'm a product engineer based in Bandung, Indonesia, with 2+ years of building backend systems, internal tools and AI-powered products end to end. I'm most interested in product engineering, AI automation and backend work, where I can take a product from the problem to production.",
  /** Under the role on the portrait: what Danny works on, not where. */
  focus: "Backend and AI automation",
  availability: "Available for freelance and contract projects",
  education: {
    degree: "Informatics Engineering",
    school: "UIN Sunan Gunung Djati Bandung",
    /** "YYYY-MM", used by the timeline. */
    start: "2022-08",
    end: "2026-09",
    date: "Aug 2022 – Sep 2026",
  },
};

export type Job = {
  id: string;
  company: string;
  title: string;
  /** "YYYY-MM". */
  start: string;
  /** "YYYY-MM". Missing while the job is current. */
  end?: string;
  notes: string;
  /** How the job reads inside the timeline sentence. */
  say: string;
  highlight?: string;
  /** The project whose demo shows what was built there. */
  projectSlug?: string;
};

export const experience: Job[] = [
  {
    id: "solve",
    company: "Solve Education!",
    title: "Product Engineer",
    start: "2026-04",
    notes: "Product engineering and workflow automation for an education technology organization.",
    say: "Product Engineer at Solve Education!",
  },
  {
    id: "studyo",
    company: "Studyo.io",
    title: "Backend Developer, part-time",
    start: "2026-01",
    notes: "Backend for in-app purchases, subscriptions, automated payouts, and admin analytics.",
    say: "part-time Backend Developer at Studyo.io",
    projectSlug: "subscription-payments-payouts",
  },
  {
    id: "m101",
    company: "PT Muslim Seratus Satu",
    title: "Backend Developer",
    start: "2025-11",
    end: "2025-12",
    notes: "REST APIs and event-driven services on Kafka for real-time data sync and notifications.",
    say: "Backend Developer at PT Muslim Seratus Satu",
    highlight: "50% lower system latency",
  },
  {
    id: "medisoft",
    company: "PT Dwi Medisoft Indonesia",
    title: "Software Engineer",
    start: "2024-10",
    end: "2025-03",
    notes: "Hospital information system (SIMRS) in Vue.js and Laravel, with lab-equipment integration.",
    say: "Software Engineer at PT Dwi Medisoft Indonesia",
    highlight: "Near-100% data accuracy",
  },
];

export type Award = {
  title: string;
  issuer: string;
  date: string;
  detail?: string;
  /** The short result shown large, such as "Top 13". */
  big: string;
  rank?: number;
  fieldSize?: number;
};

export const awards: Award[] = [
  {
    title: "Google Solution Challenge 2024",
    issuer: "Google for Developers",
    date: "Apr 2024",
    detail: "Led the team that built EduConnect.",
    big: "Top 100",
  },
  {
    title: "Hackathon IT Fair XIII",
    issuer: "HIMATIF UIN Sunan Gunung Djati Bandung",
    date: "Feb 2024",
    big: "3rd Winner",
  },
  {
    title: "Hackfest Indonesia",
    issuer: "GDSC Indonesia",
    date: "Jan 2024",
    detail: "Out of 650+ registered teams.",
    big: "Top 13",
    rank: 13,
    fieldSize: 650,
  },
];

export const certifications: Award[] = [
  {
    title: "Red Hat Certified System Administrator",
    issuer: "Red Hat",
    date: "Dec 2023",
    detail: "Certification for running Linux servers.",
    big: "RHCSA",
  },
];
