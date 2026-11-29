/** What a skill's proof points at: a project demo, a job on the timeline, or the certification. */
export type EvidenceRef = { kind: "project"; slug: string } | { kind: "job"; id: string } | { kind: "cert" };

export type Skill = { name: string; evidence: { ref: EvidenceRef; text: string }[] };

const project = (slug: string, text: string) => ({ ref: { kind: "project", slug } as EvidenceRef, text });
const job = (id: string, text: string) => ({ ref: { kind: "job", id } as EvidenceRef, text });
const cert = (text: string) => ({ ref: { kind: "cert" } as EvidenceRef, text });

const KASEP = "kasep";
const ARABICARA = "arabicara";
const SCREENING = "ai-screening-service";
const LEADS = "lead-discovery-automation";
const PAYMENTS = "subscription-payments-payouts";

export const skillGroups: { name: string; skills: Skill[] }[] = [
  {
    name: "Web and backend",
    skills: [
      {
        name: "Python",
        evidence: [
          project(KASEP, "The ingredient-detection service is written in Python."),
          project(SCREENING, "The screening service is a Python microservice."),
          project(LEADS, "Part of the research pipeline."),
        ],
      },
      {
        name: "FastAPI",
        evidence: [
          project(KASEP, "Receives the photo uploads and returns matching recipes."),
          project(SCREENING, "Handles many screening requests at the same time."),
        ],
      },
      { name: "Node.js and Express", evidence: [project(ARABICARA, "The app's API runs on Node.js with Express.")] },
      {
        name: "REST APIs",
        evidence: [
          project(ARABICARA, "The API behind users, progress and gamification."),
          project(SCREENING, "Delivered as an API that recruitment platforms plug into."),
          job("m101", "REST APIs for real-time data sync and notifications."),
        ],
      },
      { name: "Kafka", evidence: [job("m101", "Event-driven services for real-time data sync and notifications.")] },
      { name: "Laravel", evidence: [job("medisoft", "The hospital information system (SIMRS).")] },
      { name: "Vue.js", evidence: [job("medisoft", "The hospital information system (SIMRS).")] },
    ],
  },
  {
    name: "AI and automation",
    skills: [
      {
        name: "LLMs",
        evidence: [
          project(SCREENING, "Produces the fit score and the list of skills found."),
          project(LEADS, "Writes each company brief in a fixed format."),
        ],
      },
      { name: "RAG", evidence: [project(SCREENING, "Grounds every evaluation in the job's actual requirements.")] },
      { name: "OpenAI API", evidence: [project(ARABICARA, "Turns photos of Arabic text into text the app can read aloud.")] },
      { name: "Text-to-speech", evidence: [project(ARABICARA, "Generates the audio for every vocabulary word.")] },
      { name: "YOLO", evidence: [project(KASEP, "A custom-trained model that detects ingredients in a photo.")] },
      { name: "OpenCV", evidence: [project(KASEP, "Part of the image pipeline behind ingredient detection.")] },
      { name: "n8n", evidence: [project(LEADS, "Runs the research workflow step by step.")] },
    ],
  },
  {
    name: "Data",
    skills: [
      { name: "PostgreSQL", evidence: [project(ARABICARA, "Stores users, progress and gamification data.")] },
      { name: "BigQuery", evidence: [project(PAYMENTS, "Feeds the admin team's analytics.")] },
    ],
  },
  {
    name: "Payments",
    skills: [
      { name: "In-app purchases", evidence: [project(PAYMENTS, "Purchase events are processed by the backend.")] },
      { name: "Subscriptions", evidence: [project(PAYMENTS, "Handled in the same pipeline as purchases.")] },
      { name: "Wise API", evidence: [project(PAYMENTS, "Sends payouts automatically instead of manual transfers.")] },
    ],
  },
  {
    name: "Cloud and servers",
    skills: [
      { name: "Docker", evidence: [project(KASEP, "The service is containerised for a reproducible deployment.")] },
      { name: "AWS EC2", evidence: [project(KASEP, "Hosts the live MVP.")] },
      {
        name: "Google Cloud Storage",
        evidence: [project(ARABICARA, "Stores generated audio and images and serves them to the app.")],
      },
      { name: "Linux", evidence: [cert("Red Hat Certified System Administrator (RHCSA), Dec 2023.")] },
    ],
  },
];

/** The words of the Skills section that are not a skill's own: the panel title and what each proof links to. */
export const skillsCopy = {
  /** Start of the panel title; the skill's name follows it. */
  proofTitle: "Where I used",
  project: { kind: "Project", cta: "Try the project" },
  job: { kind: "Job", cta: "See it on the timeline" },
  cert: { kind: "Certification", cta: "See it in awards" },
} as const;
