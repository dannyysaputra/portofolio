import TryHint from "@/components/ui/TryHint";

type SectionHeadProps = {
  /** Section id. The heading gets `${id}-title`, for `aria-labelledby` on the section. */
  id: string;
  title: string;
  sub?: string;
  tryHint?: string;
};

export default function SectionHead({ id, title, sub, tryHint }: SectionHeadProps) {
  return (
    <div className="mb-8" data-reveal>
      <h2 id={`${id}-title`} className="type-title">
        {title}
      </h2>
      {sub ? <p className="mt-2 max-w-[60ch] text-base text-muted">{sub}</p> : null}
      {tryHint ? <TryHint>{tryHint}</TryHint> : null}
    </div>
  );
}
