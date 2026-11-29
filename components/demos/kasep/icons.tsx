import type { ReactNode } from "react";

/*
 * The twelve ingredient drawings of the Kasep demo, by ingredient key. They
 * are small illustrations of food, so they carry their own colours instead of
 * the interface tokens (see DESIGN.md, Shape and depth).
 */

/** Garlic and shallot are the same bulb in two colours. */
const bulb = (fill: string, stroke: string): ReactNode => (
  <>
    <path d="M24 7c2 7 13 11 13 21a13 11 0 0 1-26 0c0-10 11-14 13-21z" fill={fill} stroke={stroke} strokeWidth="1.5" />
    <path d="M24 14v24M18 22c-2 5-2 10 0 15M30 22c2 5 2 10 0 15" fill="none" stroke={stroke} strokeWidth="1.2" />
  </>
);

const DRAWINGS: Record<string, ReactNode> = {
  egg: (
    <>
      <ellipse cx="24" cy="26" rx="13" ry="16" fill="#f6efe0" />
      <ellipse cx="19" cy="19" rx="4" ry="6" fill="#fff" opacity=".7" />
    </>
  ),
  rice: (
    <>
      <ellipse cx="24" cy="22" rx="15" ry="8" fill="#fff" />
      <path d="M7 23h34a17 17 0 0 1-34 0z" fill="#4a6fb5" />
      <rect x="17" y="38" width="14" height="3" rx="1.5" fill="#3a5890" />
    </>
  ),
  tempe: (
    <>
      <rect x="7" y="14" width="34" height="21" rx="4" fill="#ead9ab" />
      <g fill="#c7a660">
        <circle cx="14" cy="21" r="2.2" />
        <circle cx="23" cy="19" r="2.2" />
        <circle cx="33" cy="22" r="2.2" />
        <circle cx="18" cy="29" r="2.2" />
        <circle cx="28" cy="29" r="2.2" />
        <circle cx="36" cy="30" r="1.8" />
      </g>
    </>
  ),
  tofu: (
    <>
      <path d="M10 17l14-6 14 6v16l-14 6-14-6z" fill="#faf6ea" stroke="#d6ccb3" strokeWidth="1.5" />
      <path d="M10 17l14 6 14-6M24 23v16" fill="none" stroke="#d6ccb3" strokeWidth="1.5" />
    </>
  ),
  chicken: (
    <g transform="rotate(-35 24 24)">
      <rect x="21" y="26" width="6" height="16" rx="3" fill="#f3ead8" />
      <circle cx="21.5" cy="42" r="3.4" fill="#f3ead8" />
      <circle cx="26.5" cy="42" r="3.4" fill="#f3ead8" />
      <ellipse cx="24" cy="18" rx="12" ry="14" fill="#d58a45" />
      <ellipse cx="20" cy="13" rx="4" ry="6" fill="#e8a865" opacity=".7" />
    </g>
  ),
  kangkung: (
    <>
      <g fill="none" stroke="#3f8f4f" strokeWidth="2.4" strokeLinecap="round">
        <path d="M24 42V18M24 34L13 24M24 30l11-9" />
      </g>
      <g fill="#58b368">
        <path d="M24 20c-6-4-6-11 0-15 6 4 6 11 0 15z" />
        <path d="M14 25c-7 0-10-5-9-11 7 0 10 5 9 11z" />
        <path d="M34 22c1-6 5-10 11-9-1 6-5 10-11 9z" />
      </g>
    </>
  ),
  carrot: (
    <g transform="rotate(-30 24 24)">
      <path d="M12 15c12 1 24 5 30 9-6 4-18 8-30 9-4-6-4-12 0-18z" fill="#f08a3c" />
      <path d="M12 24L3 19M12 24L2 25M12 24l-8 7" stroke="#58b368" strokeWidth="3" strokeLinecap="round" />
    </g>
  ),
  potato: (
    <>
      <ellipse cx="24" cy="25" rx="16" ry="12" fill="#c9a26b" transform="rotate(-14 24 25)" />
      <g fill="#a17f4d">
        <circle cx="17" cy="23" r="1.5" />
        <circle cx="27" cy="19" r="1.5" />
        <circle cx="30" cy="29" r="1.5" />
        <circle cx="21" cy="31" r="1.3" />
      </g>
    </>
  ),
  tomato: (
    <>
      <circle cx="24" cy="27" r="14" fill="#e2493b" />
      <ellipse cx="19" cy="22" rx="4" ry="5" fill="#f07a6c" opacity=".7" />
      <path d="M24 14l-7-3 5 5-5 3 7-1 7 1-5-3 5-5z" fill="#4f9e5a" />
    </>
  ),
  chili: (
    <>
      <path d="M11 15c2 14 12 23 28 23-11-3-19-11-21-24z" fill="#d9342b" />
      <path d="M11 16c1-4 4-6 8-6" fill="none" stroke="#4f9e5a" strokeWidth="3" strokeLinecap="round" />
    </>
  ),
  garlic: bulb("#f4efe6", "#c9bfa9"),
  shallot: bulb("#b24f86", "#7f3460"),
};

/** The keys that have a drawing; `lib/demos/kasep.test.ts` checks them against the ingredient list. */
export const ICON_KEYS: string[] = Object.keys(DRAWINGS);

/** One ingredient, drawn. Decoration only: the name is always written beside it. */
export function IngredientIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 48 48" aria-hidden="true" focusable="false">
      {DRAWINGS[name]}
    </svg>
  );
}
