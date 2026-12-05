import { describe, expect, it } from "vitest";
import golden from "@shared/search/golden.json";
import { chunkNote } from "@shared/search/index.ts";

describe("shared search chunker", () => {
  it("chunks the golden notes to the golden entries", () => {
    const entries = golden.notes.flatMap((note) => chunkNote(note.path, note.text));
    expect(entries).toEqual(golden.entries);
  });
});
