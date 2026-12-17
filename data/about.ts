import { awards, profile } from "./profile";

export const about = {
  status: "Open to full-time roles",
  location: `Remote or ${profile.location}`,
  social: { github: "GitHub", linkedin: "LinkedIn", email: "Email" },
  headline: "Backend Engineer",
  headlineAccent: "Payments & AI automation",
  primaryCta: { label: "Try payout demo", href: "#demo-subscription-payments-payouts" },
  secondaryCta: { label: "Download CV", href: "/Danny_Suggi_Saputra_CV.pdf" },
  portraitAlt: "Portrait of Danny Suggi Saputra",
};

const hackfest = awards.find((award) => award.fieldSize);
export const proof = [
  { icon: "money", title: "Wise API", label: "Automated payouts", href: about.primaryCta.href },
  { icon: "automate", title: "~50 per day", label: "Lookups automated", href: "#demo-lead-discovery-automation" },
  { icon: "events", title: "Kafka", label: "Event-driven services", href: "#experience" },
  ...(hackfest ? [{
    icon: "trophy" as const, title: hackfest.big, label: `Of ${hackfest.fieldSize}+ Hackfest teams`, href: "#awards",
  }] : []),
] as const;
