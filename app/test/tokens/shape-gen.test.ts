// @vitest-environment node
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import {
  KIND_ORDER,
  SHAPE_RECIPES,
  SOFTNESS,
  clipPath,
  kindRecipe,
  shapeVars,
  type Recipe,
  type ShapeSet,
  type Softness,
} from "../../tokens/shape-gen.ts";
import { kindShapes } from "../../tokens/shape-roles.ts";
import { shapes } from "../../tokens/shapes.ts";

const sets: ShapeSet[] = ["today", "polygons", "stars"];
const levels = [0, 0.5, 1];
const setByLevel = sets.flatMap((set) => levels.map((level) => [set, level] as const));
const softnessNames: Softness[] = ["cut", "firm", "soft", "plush"];
const circle = "circle(50% at 50% 50%)";

type Cornered = Exclude<Recipe, { kind: "fixed" }>;

const cornered = Object.entries(SHAPE_RECIPES).filter(
  (entry): entry is [string, Cornered] => entry[1].kind !== "fixed",
);

function points(css: string): [number, number][] {
  const nums = [...css.matchAll(/(\d+(?:\.\d+)?)%/g)].map((m) => Number(m[1]));
  return Array.from({ length: nums.length / 2 }, (_, i) => [nums[i * 2]!, nums[i * 2 + 1]!]);
}

function cornerCount(recipe: Cornered): number {
  if (recipe.kind === "poly") return recipe.sides;
  if (recipe.kind === "star") return recipe.points * 2;
  return recipe.pts.length;
}

function outside(css: string): string[] {
  return points(css)
    .filter(([x, y]) => !(x >= 0 && x <= 100 && y >= 0 && y <= 100))
    .map(([x, y]) => `${x}% ${y}%`);
}

describe("every point stays inside 0 to 100%", () => {
  it.each(setByLevel)("in the %s set at softness %s", (set, level) => {
    const found = KIND_ORDER.flatMap((kind) =>
      outside(clipPath(kindRecipe(set, kind), level)).map((point) => `${kind} ${point}`),
    );
    assert.deepEqual(found, []);
  });

  it("in every recipe at the four named softness steps", () => {
    const found = Object.entries(SHAPE_RECIPES).flatMap(([name, recipe]) =>
      softnessNames
        .map((name) => SOFTNESS[name])
        .flatMap((radius) =>
          outside(clipPath(recipe, radius)).map((point) => `${name} at ${radius}: ${point}`),
        ),
    );
    assert.deepEqual(found, []);
  });

  it.each(setByLevel)("with a real polygon in the %s set at softness %s", (set, level) => {
    const empty = KIND_ORDER.filter((kind) => {
      const css = clipPath(kindRecipe(set, kind), level);
      return css !== circle && points(css).length < 3;
    });
    assert.deepEqual(empty, []);
  });
});

describe("softness 0", () => {
  it("gives one point per corner of each recipe", () => {
    const built = Object.fromEntries(
      cornered.map(([name, recipe]) => [name, points(clipPath(recipe, 0)).length]),
    );
    const expected = Object.fromEntries(
      cornered.map(([name, recipe]) => [name, cornerCount(recipe)]),
    );
    assert.deepEqual(built, expected);
  });

  it("gives a diamond its four raw corners", () => {
    assert.equal(
      clipPath(SHAPE_RECIPES.diamond, 0),
      "polygon(50.0% 0.0%,100.0% 50.0%,50.0% 100.0%,0.0% 50.0%)",
    );
  });

  it("gives a triangle its three raw corners", () => {
    assert.equal(clipPath(SHAPE_RECIPES.triad, 0), "polygon(50.0% 0.0%,100.0% 100.0%,0.0% 100.0%)");
  });

  it("gives a path recipe its own points", () => {
    assert.equal(
      clipPath(SHAPE_RECIPES.shield, 0),
      "polygon(0.0% 0.0%,100.0% 0.0%,100.0% 50.0%,50.0% 100.0%,0.0% 50.0%)",
    );
  });

  it.each(cornered)("adds points to %s when the corners get soft", (_, recipe) => {
    assert.ok(
      points(clipPath(recipe, 0.5)).length > cornerCount(recipe),
      `got ${points(clipPath(recipe, 0.5)).length}`,
    );
  });

  it.each(["circle", "egg"] as const)("leaves the %s as it is at any softness", (name) => {
    assert.equal(clipPath(SHAPE_RECIPES[name], 0), clipPath(SHAPE_RECIPES[name], 1));
  });
});

describe("the three sets", () => {
  it("name only kinds that have a kind shape role", () => {
    assert.deepEqual(
      KIND_ORDER.filter((kind) => !(kind in kindShapes)),
      [],
    );
  });

  it("write the shape variables the built CSS already has", () => {
    assert.deepEqual(
      Object.keys(shapeVars("stars", SOFTNESS.soft)),
      KIND_ORDER.map((kind) => `--shape-${kindShapes[kind]}`),
    );
  });

  it.each(["polygons", "stars"] as const)("%s differs from today's set on every kind", (set) => {
    const same = KIND_ORDER.filter(
      (kind) => clipPath(kindRecipe(set, kind), 0.1) === clipPath(kindRecipe("today", kind), 0.1),
    );
    assert.deepEqual(same, []);
  });
});

describe("Seafoam keeps today's exact shapes", () => {
  it.each(softnessNames)(
    "the generated today's set at %s softness is not the shapes.ts polygon, so Seafoam cannot use it",
    (name) => {
      const same = KIND_ORDER.filter(
        (kind) => clipPath(kindRecipe("today", kind), SOFTNESS[name]) === shapes[kindShapes[kind]],
      );
      assert.deepEqual(same, ["other"]);
    },
  );
});
