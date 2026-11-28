import type { ReactNode } from "react";
import { profile } from "@/data/profile";
import { sectionsNavLabel } from "@/data/sections";
import type { NavItem } from "./Shell";

// The side menu. `data-cloud-dock` marks where the 3D backdrop parks itself
// once the visitor scrolls past About.
export default function Rail({ items, children }: { items: NavItem[]; children?: ReactNode }) {
  return (
    <aside className="rail" data-cloud-dock>
      <div>
        <b className="type-heading block">{profile.name}</b>
        <span className="text-muted">{profile.tagline}</span>
      </div>
      <nav aria-label={sectionsNavLabel} data-nav>
        {items.map((item) => (
          <a key={item.href} href={item.href}>
            <span>{item.label}</span>
            {item.count === undefined ? null : <span className="rail-count">{item.count}</span>}
          </a>
        ))}
      </nav>
      {children}
    </aside>
  );
}
