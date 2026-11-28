import type { ReactNode } from "react";
import Tilt from "@/components/ui/Tilt";

type PortraitProps = {
  /** What sits in the frame: the photo here, a project poster on a story page. */
  children: ReactNode;
  /** Two small floating labels: `a` at the lower left, `b` at the upper right. */
  tags?: { a?: ReactNode; b?: ReactNode };
};

// The tilting frame with the offset brass outline. `data-cloud-anchor` marks
// the spot the 3D backdrop gathers around while About is on screen.
export default function Portrait({ children, tags }: PortraitProps) {
  return (
    <div className="portrait" data-cloud-anchor>
      <Tilt max={10} className="portrait-pin">
        {children}
        {tags?.a ? <span className="portrait-tag portrait-tag-a">{tags.a}</span> : null}
        {tags?.b ? <span className="portrait-tag portrait-tag-b">{tags.b}</span> : null}
      </Tilt>
    </div>
  );
}
