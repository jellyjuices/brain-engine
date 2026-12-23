import { describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";

describe("the builder buttons with nothing picked", () => {
  it.each([
    [copy.sort.addKnown("Imani Clarke", []), "Add Imani Clarke to a subject"],
    [copy.sort.addKnown("Imani Clarke", ["Health"]), "Add Imani Clarke to Health"],
    [copy.sort.addKnown("Imani Clarke", ["Health", "Home"]), "Add Imani Clarke to 2 subjects"],
    [copy.sort.addCount(0, "Imani Clarke"), "Add notes to Imani Clarke"],
    [copy.sort.addCount(2, "Imani Clarke"), "Add 2 to Imani Clarke"],
  ])("reads %s", (shown, words) => {
    expect(shown).toBe(words);
  });
});
