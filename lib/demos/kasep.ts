import type { Recipe } from "@/data/demo-samples";

/** How many ingredients the board holds. */
export const BOARD_MAX = 6;

/** How many of a recipe's ingredients must be on the board before it is suggested. */
const MIN_OWNED = 2;

/** How many recipes a photo returns. */
const TOP = 3;

export type RecipeMatch = { name: string; about: string; have: string[]; missing: string[] };

/**
 * Puts an ingredient on the board, or takes it off when it is already there.
 * A new one goes last. `full` is true when the board had no room and the add
 * was refused; the list is then returned as it was.
 */
export function toggleIngredient(sel: string[], key: string, max: number = BOARD_MAX): { sel: string[]; full: boolean } {
  if (sel.includes(key)) return { sel: sel.filter((k) => k !== key), full: false };
  if (sel.length >= max) return { sel, full: true };
  return { sel: [...sel, key], full: false };
}

/**
 * The recipes the board can go towards: those with at least two ingredients
 * on it, the most complete first, then the one that uses more of the board.
 * Ties keep the order of `recipes`. Three at most.
 */
export function matchRecipes(sel: string[], recipes: Recipe[]): RecipeMatch[] {
  return recipes
    .map((recipe) => ({
      name: recipe.name,
      about: recipe.about,
      have: recipe.needs.filter((k) => sel.includes(k)),
      missing: recipe.needs.filter((k) => !sel.includes(k)),
    }))
    .filter((match) => match.have.length >= MIN_OWNED)
    .sort((a, b) => {
      // Shares compared as whole numbers: a.have / a.total against b.have / b.total.
      const aTotal = a.have.length + a.missing.length;
      const bTotal = b.have.length + b.missing.length;
      return b.have.length * aTotal - a.have.length * bTotal || b.have.length - a.have.length;
    })
    .slice(0, TOP);
}
