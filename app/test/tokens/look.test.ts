// @vitest-environment node
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { LOOKS, lookVars, type Look } from "../../tokens/look.ts";
import { guardAccent, guardLook, lookFailures, withLookColours } from "../../tokens/look-guard.ts";
import { primitiveNames, themed } from "../../tokens/index.ts";
import { hexOf } from "../../tokens/resolve.ts";
import { SOFTNESS, shapeVars } from "../../tokens/shape-gen.ts";

const css = readFileSync(new URL("../../tokens/design-tokens.css", import.meta.url), "utf8");
const root = css.slice(0, css.indexOf("@media"));
const builtVars = new Map(
  [...root.matchAll(/^\s*(--[\w-]+):\s*(.+);$/gm)].map((m) => [m[1]!, m[2]!] as const),
);

const [seafoam, fridge, ...rest] = LOOKS as [Look, Look, ...Look[]];
const others = [fridge, ...rest];
const LOOK_VAR = /^--(color-(accent|neutral)-\d00|radius-scale|font-display|shape-[\w-]+)$/;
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

  it("keeps Seafoam on the fixed shapes, not the generator's", () => {
    const generated = shapeVars("today", SOFTNESS.soft);
    const vars = lookVars(seafoam);
    const same = Object.keys(generated).filter((name) => vars[name] === generated[name]);
    assert.deepEqual(same, ["--shape-circle"]);
  });

  it.each(others.map((look) => [look.id, look] as const))(
    "%s gets its own accent, radius scale and shapes",
    (_id, look) => {
      const vars = lookVars(look);
      const changed = ["--color-accent-700", "--radius-scale", "--shape-cookie"].filter(
        (name) => vars[name] !== builtVars.get(name),
      );
      assert.deepEqual(changed, ["--color-accent-700", "--radius-scale", "--shape-cookie"]);
    },
  );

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

  it("keeps the accent of a look that already passes", () =>
    assert.deepEqual(
      LOOKS.map((look) => guardAccent(look)),
      LOOKS.map((look) => look.accent),
    ));

  it("swaps the look colours in for a check", () =>
    assert.equal(
      withLookColours(fridge, () => primitiveNames["color-accent-700"]),
      lookVars(fridge)["--color-accent-700"],
    ));

  it("puts today's colours back after a check", () => {
    const before = { ...primitiveNames };
    withLookColours(fridge, () => primitiveNames["color-accent-700"]);
    assert.deepEqual(primitiveNames, before);
  });
});
