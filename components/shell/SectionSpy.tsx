"use client";

import { useEffect } from "react";

const LINKS = "[data-nav] a, [data-dock] a";
/** A section is "current" while it crosses a thin band a little above the middle of the viewport. */
const BAND = "-35% 0px -60% 0px";

function atEndOfPage(): boolean {
  const max = document.documentElement.scrollHeight - window.innerHeight;
  return max > 0 && max - window.scrollY < 4;
}

/**
 * Marks the menu link of the section being read with `aria-current="true"`.
 * Renders nothing. At the bottom of the page the last id wins, because a
 * short last section never reaches the band.
 */
export default function SectionSpy({ ids }: { ids: string[] }) {
  const key = ids.join(" ");

  useEffect(() => {
    const order = key.split(" ").filter(Boolean);
    if (order.length === 0 || !("IntersectionObserver" in window)) return;

    const inBand = new Set<string>();
    let current: string | null = null;

    const update = () => {
      const next = atEndOfPage()
        ? order[order.length - 1]
        : (order.find((id) => inBand.has(id)) ?? current ?? order[0]);
      if (next === current) return;
      current = next;
      document.querySelectorAll(LINKS).forEach((link) => {
        if (link.getAttribute("href") === `#${next}`) link.setAttribute("aria-current", "true");
        else link.removeAttribute("aria-current");
      });
    };

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) inBand.add(entry.target.id);
          else inBand.delete(entry.target.id);
        }
        update();
      },
      { rootMargin: BAND },
    );
    for (const id of order) {
      const section = document.getElementById(id);
      if (section) observer.observe(section);
    }

    // The observer is silent while the band stays inside one section, so
    // reaching and leaving the end of the page needs the scroll position.
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
    };
  }, [key]);

  return null;
}
