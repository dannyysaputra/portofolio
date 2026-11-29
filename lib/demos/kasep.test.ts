import { it, expect } from "vitest";
import { matchRecipes, toggleIngredient } from "./kasep";
import { RECIPES, type Recipe } from "@/data/demo-samples";

it("suggests what the default board can cook", () => {
  const m = matchRecipes(["egg", "rice", "shallot", "chili"], RECIPES);
  expect(m.map((r) => r.name)).toEqual(["Telur dadar", "Nasi goreng", "Sambal tomat"]);
  expect(m[1].missing).toEqual(["garlic"]);
  expect(m[2].missing).toEqual(["tomato"]);
});
it("suggests nothing for one or zero ingredients", () => {
  expect(matchRecipes([], RECIPES)).toEqual([]);
  expect(matchRecipes(["tofu"], RECIPES)).toEqual([]);
});
it("holds six ingredients at most", () => {
  const six = ["egg", "rice", "shallot", "chili", "garlic", "tofu"];
  expect(toggleIngredient(six, "carrot")).toEqual({ sel: six, full: true });
  expect(toggleIngredient(six, "tofu").sel).toHaveLength(5);
});

// Beyond the plan's three tests.

it("puts a new ingredient last and takes one off without disturbing the rest", () => {
  expect(toggleIngredient(["egg", "rice"], "tofu")).toEqual({ sel: ["egg", "rice", "tofu"], full: false });
  expect(toggleIngredient(["egg", "rice", "tofu"], "rice")).toEqual({ sel: ["egg", "tofu"], full: false });
  expect(toggleIngredient([], "egg")).toEqual({ sel: ["egg"], full: false });
});
it("never changes the list it was given", () => {
  const sel = ["egg", "rice"];
  toggleIngredient(sel, "tofu");
  toggleIngredient(sel, "egg");
  expect(sel).toEqual(["egg", "rice"]);
});
it("takes the limit it is given, and fills up to it exactly", () => {
  expect(toggleIngredient(["egg", "rice"], "tofu", 2)).toEqual({ sel: ["egg", "rice"], full: true });
  expect(toggleIngredient(["egg"], "rice", 2)).toEqual({ sel: ["egg", "rice"], full: false });
  const five = ["egg", "rice", "shallot", "chili", "garlic"];
  expect(toggleIngredient(five, "tofu")).toEqual({ sel: [...five, "tofu"], full: false });
});
it("lists what a recipe has and lacks in the recipe's own order, with its description", () => {
  const [, nasi] = matchRecipes(["chili", "shallot", "rice", "egg"], RECIPES);
  expect(nasi).toEqual({
    name: "Nasi goreng",
    about: "Fried rice with egg, shallot and chili",
    have: ["rice", "egg", "shallot", "chili"],
    missing: ["garlic"],
  });
});
it("needs two owned ingredients: one is not enough, two is", () => {
  const recipes: Recipe[] = [
    { name: "One", about: "", needs: ["a", "x", "y"] },
    { name: "Two", about: "", needs: ["a", "b", "x"] },
  ];
  expect(matchRecipes(["a", "b"], recipes).map((r) => r.name)).toEqual(["Two"]);
});
it("ranks by the share owned, then by how many, then keeps the given order", () => {
  const recipes: Recipe[] = [
    { name: "Half of four", about: "", needs: ["a", "b", "x", "y"] },
    { name: "Half of six", about: "", needs: ["a", "b", "c", "x", "y", "z"] },
    { name: "All of two", about: "", needs: ["a", "b"] },
    { name: "Also half of four", about: "", needs: ["b", "c", "x", "y"] },
  ];
  expect(matchRecipes(["a", "b", "c"], recipes).map((r) => r.name)).toEqual(["All of two", "Half of six", "Half of four"]);
  // A larger count does not beat a larger share.
  const two: Recipe[] = [
    { name: "Three of five", about: "", needs: ["a", "b", "c", "x", "y"] },
    { name: "Two of three", about: "", needs: ["a", "b", "x"] },
  ];
  expect(matchRecipes(["a", "b", "c"], two).map((r) => r.name)).toEqual(["Two of three", "Three of five"]);
});
it("returns three at most, and fewer when fewer match", () => {
  expect(matchRecipes(["egg", "rice", "shallot", "chili", "garlic", "tofu"], RECIPES)).toHaveLength(3);
  expect(matchRecipes(["kangkung", "garlic"], RECIPES).map((r) => r.name)).toEqual(["Tumis kangkung"]);
  expect(matchRecipes(["rice", "kangkung"], RECIPES)).toEqual([]);
});
it("leaves the recipes it was given as they were", () => {
  const before = JSON.stringify(RECIPES);
  matchRecipes(["egg", "rice", "shallot", "chili"], RECIPES);
  expect(JSON.stringify(RECIPES)).toBe(before);
});
it("has a drawing for every ingredient, and none for anything else", async () => {
  const { ICON_KEYS } = await import("@/components/demos/kasep/icons");
  const { INGREDIENTS, DEFAULT_BOARD } = await import("@/data/demo-samples");
  expect([...ICON_KEYS].sort()).toEqual(INGREDIENTS.map((item) => item.key).sort());
  expect(DEFAULT_BOARD).toEqual(["egg", "rice", "shallot", "chili"]);
});
