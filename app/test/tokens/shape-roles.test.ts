// @vitest-environment node
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { kindShapes, shapeRoles } from "../../tokens/shape-roles.ts";
import { shapes } from "../../tokens/shapes.ts";

const css = readFileSync(new URL("../../tokens/design-tokens.css", import.meta.url), "utf8");
const root = css.slice(0, css.indexOf("@media"));
const vars = new Map(
  [...root.matchAll(/^\s*--([\w-]+):\s*(.+);$/gm)].map((m) => [m[1]!, m[2]!] as const),
);

function shapeOf(name: string): string {
  const value = vars.get(name);
  assert.ok(value, `--${name} is in the built CSS`);
  const ref = /^var\(--shape-([\w-]+)\)$/.exec(value);
  if (!ref) return name.replace(/^shape-/, "");
  return shapeOf(`shape-${ref[1]}`);
}

function radiusAtScale(name: string): string {
  const value = vars.get(name) ?? "";
  const scale = Number(vars.get("radius-scale"));
  const calc = /^calc\((\d+)px \* var\(--radius-scale\)\)$/.exec(value);
  return calc ? `${Number(calc[1]) * scale}px` : value;
}

const today = {
  kinds: {
    add: "cookie",
    todo: "scallop",
    journal: "blossom",
    person: "egg",
    place: "clover",
    thing: "puff",
    resource: "hexagon",
    intake: "flower",
    other: "circle",
    area: "pebble",
    project: "squircle",
    group: "house",
    topic: "triad",
    event: "burst",
    note: "diamond",
    goal: "pentagon",
    decision: "octagon",
    capture: "shield",
    lens: "arch",
  },
  roles: {
    "journal-sheet": "blossom-square",
    "journal-full": "blossom-full",
    "toast-success": "cookie",
    "toast-error": "burst",
    "toast-warning": "triad",
    "toast-info": "blossom",
    "toast-neutral": "squircle",
    swatch: "cookie",
  },
  radius: { sm: "8px", md: "16px", lg: "20px", xl: "26px", full: "999px" },
};

function resolveEach(keys: string[], resolve: (key: string) => string) {
  return Object.fromEntries(keys.map((key) => [key, resolve(key)]));
}

describe("shape roles in the built CSS", () => {
  it("resolves each --shape-kind-* to today's kind shape", () => {
    const built = resolveEach(Object.keys(kindShapes), (kind) => shapeOf(`shape-kind-${kind}`));
    assert.deepEqual(built, today.kinds);
  });

  it("resolves each role to today's shape", () => {
    const built = resolveEach(Object.keys(shapeRoles), (role) => shapeOf(`shape-${role}`));
    assert.deepEqual(built, today.roles);
  });

  it("gives every kind its own shape", () => {
    const used = Object.values(kindShapes);
    assert.deepEqual(
      used.filter((shape, i) => used.indexOf(shape) !== i),
      [],
    );
  });

  it("keeps role names apart from shape names", () => {
    const clashes = [...Object.keys(shapeRoles), "kind"].filter((role) => role in shapes);
    assert.deepEqual(clashes, []);
  });
});

describe("radius scale in the built CSS", () => {
  it("resolves each radius at scale 1 to today's px value", () => {
    const built = resolveEach(Object.keys(today.radius), (step) => radiusAtScale(`radius-${step}`));
    assert.deepEqual(
      { scale: vars.get("radius-scale"), ...built },
      { scale: "1", ...today.radius },
    );
  });

  it("keeps radius-full as a fixed value off the scale", () =>
    assert.equal(vars.get("radius-full"), "999px"));
});
