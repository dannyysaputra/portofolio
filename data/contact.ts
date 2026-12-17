import type { TrackEventName } from "@/lib/track";
import { profile } from "./profile";

// WhatsApp link in the form https://wa.me/<country code><number> (digits only, no "+").
// Number taken from the public CV (public/Danny_Suggi_Saputra_CV.pdf).
export const WHATSAPP_URL = "https://wa.me/6289531519787";

export const WHATSAPP_PREFILL = "Hi Danny, I'd like to discuss an opportunity with you.";

export const whatsappHref = `${WHATSAPP_URL}?text=${encodeURIComponent(WHATSAPP_PREFILL)}`;

export type ContactLink = {
  label: string;
  href: string;
  /** The click event this link reports, where one exists for it. */
  track?: TrackEventName;
};

/** The three ways to reach Danny besides email, in the order they are shown. The first is the main one. */
export const contactLinks: ContactLink[] = [
  { label: "WhatsApp", href: whatsappHref, track: "whatsapp_click" },
  { label: "LinkedIn", href: profile.linkedin },
  { label: "GitHub", href: profile.github },
];

/** What the copy button says: at rest, after copying, and when the browser refuses the clipboard. */
export const contactCopy = {
  copy: "Copy email",
  copied: "Copied",
  selected: "Selected, now copy it",
};
