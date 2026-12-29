// @vitest-environment node
import { describe, expect, it } from "vitest";
import { withRelated, withRelatedOf } from "@/lib/notes/related.ts";
import { note } from "../../helpers.ts";

const PATH = "journal/walk.md";
const MIKA = note("people/mika-laine.md", "", { title: "Mika [M] Laine" });
const TWO =
  "Text.\n\n# Related\n\n- [Noor](../people/noor.md) · about\n- [Road bike](../things/road-bike.md) · used\n";
const TWO_MIKA =
  "Text.\n\n# Related\n\n- [Mika M Laine](../people/mika-laine.md)\n- [Road bike](../things/road-bike.md) · used\n";
const NONE = "Text.\n";
const ONE_MIKA = "Text.\n\n# Related\n\n- [Mika M Laine](../people/mika-laine.md)\n";

describe("the first line under # Related", () => {
  it.each([
    { name: "takes the place of the first line and keeps the others", body: TWO, after: TWO_MIKA },
    { name: "makes the section when there is none", body: NONE, after: ONE_MIKA },
    { name: "stays the same for the same note", body: TWO_MIKA, after: TWO_MIKA },
  ])("a pick $name", ({ body, after }) => {
    expect(withRelated({ path: PATH, body }, MIKA)).toBe(after);
  });

  it.each([
    { name: "the line that was there", body: TWO_MIKA, before: TWO },
    { name: "a note with no section", body: ONE_MIKA, before: NONE },
  ])("a pick that is refused puts back $name", ({ body, before }) => {
    expect(withRelatedOf({ path: PATH, body }, { path: PATH, body: before })).toBe(before);
  });
});
