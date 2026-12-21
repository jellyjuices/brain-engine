// @vitest-environment node
import { describe, expect, it } from "vitest";
import { knownInLine } from "@/lib/notes/known-in-line.ts";
import { note } from "../../helpers.ts";

const garage = note("topics/garage.md", "", { title: "Garage", type: "Topic" });
const riley = note("people/riley-chen.md", "", { title: "Riley Chen", type: "Person" });
const rileyB = note("people/riley-ng.md", "", { title: "Riley Ng", type: "Person" });
const al = note("people/al.md", "", { title: "Al", type: "Person" });
const capture = note("inbox/2026-11-06-1138-x.md", "", { title: "x", type: "Capture" });
const notes = [garage, riley, rileyB, al, capture];
const path = "inbox/2026-11-06-1138-x.md";
const now = "2026-12-01";

describe("knownInLine", () => {
  it("reads a date prefix", () => {
    expect(knownInLine(notes, "2026-12-20: Call", path, now)).toEqual({ when: "2026-12-20" });
  });

  it("reads a When word prefix", () => {
    expect(knownInLine(notes, "someday: Call", path, now)).toEqual({ when: "someday" });
  });

  it("reads a trailing date, also in the past", () => {
    expect(knownInLine(notes, "Call back 2026-01-05", path, now)).toEqual({ when: "2026-01-05" });
  });

  it("reads a link to a subject note", () => {
    expect(knownInLine(notes, "Fix [Garage](../topics/garage.md)", path, now)).toEqual({
      into: "topics/garage.md",
    });
  });

  it("ignores a link to a capture or to a note that is not there", () => {
    const text = "See [x](x.md) and [y](../topics/none.md)";
    expect(knownInLine(notes, text, path, now)).toEqual({});
  });

  it("reads an @Name, by title or first word, with any case", () => {
    expect(knownInLine(notes, "Fix @garage", path, now).into).toBe("topics/garage.md");
    expect(knownInLine(notes, "Fix @AL", path, now).into).toBe("people/al.md");
  });

  it("gives no subject for an unknown @Name or one with two matches", () => {
    expect(knownInLine(notes, "Fix @Nobody", path, now)).toEqual({});
    expect(knownInLine(notes, "Call @Riley", path, now)).toEqual({});
  });

  it("gives nothing for an empty line", () => {
    expect(knownInLine(notes, "   ", path, now)).toEqual({});
  });
});
