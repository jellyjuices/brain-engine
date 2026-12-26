// @vitest-environment node
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOOKS, lookVars, type Look } from "../../tokens/look.ts";
import { guardAccent, guardLook, lookFailures, withLookColours } from "../../tokens/look-guard.ts";
import { primitiveNames, themed } from "../../tokens/index.ts";
import { rgbToLch } from "../../tokens/oklch.ts";
import { hexOf } from "../../tokens/resolve.ts";

const css = readFileSync(new URL("../../tokens/design-tokens.css", import.meta.url), "utf8");
const root = css.slice(0, css.indexOf("@media"));
const builtVars = new Map(
  [...root.matchAll(/^\s*(--[\w-]+):\s*(.+);$/gm)].map((m) => [m[1]!, m[2]!] as const),
);

const [seafoam, fridge] = LOOKS as [Look, Look, ...Look[]];
const LOOK_VAR =
  /^--(color-(accent|neutral)-\d00|color-drawing-[\w-]+|radius-scale|font-display|shape-[\w-]+)$/;
const CHARACTER_APART = 0.1;
const customAccents = [0.25, 0.6, 1, 1.45, 2].flatMap((chroma) =>
  Array.from({ length: 25 }, (_, i) => ({ hue: i * 15, chroma })),
);

function sortedNames(look: Look) {
  return Object.keys(lookVars(look)).sort();
}

function fixedColourTokens() {
  return Object.keys(themed).filter(
    (name) => /^(status|area)-/.test(name) && name !== "status-done",
  );
}

function resolvedFixedColours(look: Look) {
  return withLookColours(look, () =>
    fixedColourTokens().flatMap((name) => [hexOf([name], "light"), hexOf([name], "dark")]),
  );
}

function failingCustomAccents() {
  return customAccents.filter(
    (accent) => lookFailures(guardLook({ ...fridge, accent })).length > 0,
  );
}

function oklab(hex: string) {
  const { l, c, h } = rgbToLch([1, 3, 5].map((at) => parseInt(hex.slice(at, at + 2), 16)));
  const angle = (h * Math.PI) / 180;
  return [l, c * Math.cos(angle), c * Math.sin(angle)];
}

function characterFromGround(look: Look) {
  return withLookColours(look, () =>
    (["light", "dark"] as const).flatMap((mode) =>
      ["drawing-ground", "drawing-ground-night"].map((ground) => {
        const under = oklab(hexOf([ground], mode));
        const character = oklab(hexOf(["drawing-character"], mode));
        return Math.hypot(...character.map((value, i) => value - under[i]!));
      }),
    ),
  );
}

describe("lookVars", () => {
  it("gives every look the same variable names", () =>
    assert.deepEqual(
      LOOKS.map(sortedNames),
      LOOKS.map(() => sortedNames(seafoam)),
    ));

  it("sets only look variables, never status or area colours", () =>
    assert.deepEqual(
      sortedNames(seafoam).filter((name) => !LOOK_VAR.test(name)),
      [],
    ));

  it("gives Seafoam exactly today's values from the built CSS", () => {
    const vars = lookVars(seafoam);
    const built = Object.fromEntries(Object.keys(vars).map((name) => [name, builtVars.get(name)]));
    assert.deepEqual(vars, built);
  });

  it("keeps status and area colours the same in every look", () =>
    assert.deepEqual(
      LOOKS.map(resolvedFixedColours),
      LOOKS.map(() => resolvedFixedColours(seafoam)),
    ));
});

describe("contrast guard", () => {
  it.each(LOOKS.map((look) => [look.id, look] as const))(
    "%s passes every pair, light and dark",
    (_id, look) => assert.deepEqual(lookFailures(look), []),
  );

  it("passes every custom hue from 0 to 360 after the guard", () =>
    assert.deepEqual(failingCustomAccents(), []));

  it("keeps the drawn character apart from its ground in every look and custom hue", () => {
    const custom = customAccents.map((accent) => ({ ...fridge, accent }));
    const tooClose = [...LOOKS, ...custom].filter(
      (look) => Math.min(...characterFromGround(look)) < CHARACTER_APART,
    );
    assert.deepEqual(tooClose, []);
  });

  it("keeps the accent of a look that already passes", () =>
    assert.deepEqual(
      LOOKS.map((look) => guardAccent(look)),
      LOOKS.map((look) => look.accent),
    ));

  it("puts today's colours back after a check", () => {
    const before = { ...primitiveNames };
    withLookColours(fridge, () => primitiveNames["color-accent-700"]);
    assert.deepEqual(primitiveNames, before);
  });
});
