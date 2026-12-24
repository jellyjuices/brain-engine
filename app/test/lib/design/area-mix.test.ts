// @vitest-environment node
import { describe, it } from "vitest";
import assert from "node:assert/strict";
import { areaLabel, splitAreas } from "@/lib/design/area-mix.ts";

describe("areaLabel", () => {
  it("turns a subject slug into its name", () =>
    assert.equal(areaLabel("rest-and-fun"), "Rest and fun"));
});

const six = ["health", "fitness", "money", "home", "career", "love-life"];

describe("splitAreas", () => {
  const cases: [string[], { shown: string[]; extra: number }][] = [
    [["health"], { shown: ["health"], extra: 0 }],
    [["health", "fitness"], { shown: ["health", "fitness"], extra: 0 }],
    [["health", "fitness", "money"], { shown: ["health", "fitness", "money"], extra: 0 }],
    [six, { shown: ["health", "fitness", "money"], extra: 3 }],
    [["health", "health", "fitness"], { shown: ["health", "fitness"], extra: 0 }],
  ];

  it.each(cases)("splits %j into %j", (areas, expected) =>
    assert.deepEqual(splitAreas(areas), expected),
  );
});
