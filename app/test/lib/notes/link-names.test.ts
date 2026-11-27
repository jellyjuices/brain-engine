import { describe, expect, it } from "vitest";
import { linksAsNames, namesAsLinks } from "@/lib/notes/link-names.ts";
import { fixture } from "../../helpers.ts";

const notes = fixture();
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
});
