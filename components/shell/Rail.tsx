import { profile } from "@/data/profile";
import { sectionsNavLabel } from "@/data/sections";
import type { NavItem } from "./Shell";

export default function Rail({ items }: { items: NavItem[] }) {
  return (
    <header className="masthead">
      <a className="wordmark" href="#about">
        <svg viewBox="0 0 42 40" width="42" height="40" fill="currentColor" aria-hidden="true">
          <path d="M4 4h15a16 16 0 0 1 0 32H4l5-8h10a8 8 0 0 0 0-16H4z" />
          <path d="M4 16h13l-5 8H4zM33 4h8l-4 7z" />
        </svg>
        {profile.name}
      </a>
      <nav aria-label={sectionsNavLabel} data-nav>
        {items.map((item) => (
          <a key={item.href} href={item.href}>
            {item.label}
            {item.href === "#contact" && (
              <svg aria-hidden="true" width="16" height="16" viewBox="0 0 16 16" stroke="currentColor" strokeWidth="1.6" fill="none">
                <path d="M3 13 13 3M3 3h10v10" />
              </svg>
            )}
          </a>
        ))}
      </nav>
    </header>
  );
}
