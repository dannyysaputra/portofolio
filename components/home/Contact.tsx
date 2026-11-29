import Button from "@/components/ui/Button";
import { CopyEmailButton } from "@/components/ui/CopyEmailButton";
import SectionHead from "@/components/ui/SectionHead";
import { contactLinks } from "@/data/contact";
import { profile } from "@/data/profile";
import { sections } from "@/data/sections";

const SECTION_ID = "contact";
const head = sections.find((section) => section.id === SECTION_ID);

/**
 * The last section: three links out and the email address. The first link is
 * the main one and gets the filled button; the rest are outlined.
 */
export default function Contact({ shape }: { shape: number }) {
  return (
    <section id={SECTION_ID} aria-labelledby={`${SECTION_ID}-title`} data-cloud-shape={shape}>
      <SectionHead id={SECTION_ID} title={head?.title ?? "Contact"} sub={head?.sub} tryHint={head?.tryHint} />
      <div className="flex flex-col gap-3.5" data-contact-block data-reveal>
        <div data-contact-links className="flex flex-wrap items-center gap-2.5">
          {contactLinks.map((link, index) => (
            <Button
              key={link.label}
              href={link.href}
              external
              variant={index === 0 ? "primary" : "secondary"}
              {...(link.track ? { "data-track": link.track, "data-track-location": SECTION_ID } : {})}
            >
              {link.label}
            </Button>
          ))}
        </div>
        <CopyEmailButton email={profile.email} location={SECTION_ID} />
      </div>
    </section>
  );
}
