// @vitest-environment node
import { describe, expect, it } from "vitest";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import { parseRich, richMarkdown } from "@/lib/notes/rich-text.ts";
import { fixture, note } from "../../helpers.ts";

const maya = note("people/maya.md", "", { title: "Maya", type: "Person" });
const mayaChen = note("people/maya-chen.md", "", { title: "Maya Chen", type: "Person" });
const cost = note("areas/cost.md", "", { title: "Cost $$ plan $& more", type: "Area" });
const plan = note("areas/q1.md", "", { title: "Q1 *plan*", type: "Area" });
const notes = [...fixture(), maya, mayaChen, cost, plan];
const FROM = "areas/fitness.md";

describe("links as names", () => {
  it("shows a link to a known note as @Name", () => {
    const got = linksAsNames("Call [Alex](../people/alex.md) today", FROM, notes);
    expect(got).toEqual({ text: "Call @Alex today", names: ["Alex"] });
  });

  it("leaves a link to an unknown place as it is", () => {
    const body = "See [the docs](https://example.org/docs) first";
    expect(linksAsNames(body, FROM, notes)).toEqual({ text: body, names: [] });
  });

  it("writes the names back as the same links", () => {
    const body = "Call [Alex](../people/alex.md) and [Sam](../people/sam.md).";
    const shown = linksAsNames(body, FROM, notes);
    expect(namesAsLinks(shown.text, FROM, shown.names, notes)).toBe(body);
  });

  it.each([
    [
      "does not turn @Mayaville into a link to Maya",
      "Visit @Mayaville and @Maya.",
      "Maya",
      "Visit @Mayaville and [Maya](../people/maya.md).",
    ],
    [
      "does not link a plain @Maya when only Maya Chen was picked",
      "@Maya met @Maya Chen",
      "Maya Chen",
      "@Maya met [Maya Chen](../people/maya-chen.md)",
    ],
  ])("%s", (_name, text: string, picked: string, saved: string) => {
    expect(namesAsLinks(text, FROM, [picked], notes)).toBe(saved);
  });

  it("writes a title with dollar signs exactly as it is", () => {
    const text = namesAsLinks("See @Cost $$ plan $& more", FROM, ["Cost $$ plan $& more"], notes);
    expect(text).toBe("See [Cost $$ plan $& more](cost.md)");
  });

  it("keeps every letter of a title with stars through the box", () => {
    const body = "Read [Q1 *plan*](q1.md) soon";
    const shown = linksAsNames(body, FROM, notes);
    const rich = parseRich(shown.text, shown.names);
    expect(richMarkdown(rich)).toBe("Read @Q1 *plan* soon");
    expect(namesAsLinks(richMarkdown(rich), FROM, shown.names, notes)).toBe(body);
  });
});
