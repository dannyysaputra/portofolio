import { sectionsNavLabel } from "@/data/sections";
import type { NavItem } from "./Shell";

// The bottom bar that replaces the side menu at 900px and below.
export default function Dock({ items }: { items: NavItem[] }) {
  return (
    <nav className="dock" aria-label={sectionsNavLabel} data-dock>
      {items.map((item) => (
        <a key={item.href} href={item.href}>
          {item.label}
        </a>
      ))}
    </nav>
  );
}
