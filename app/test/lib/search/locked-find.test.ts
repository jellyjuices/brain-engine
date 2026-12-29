// @vitest-environment node
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { setPrivateWords } from "@/lib/notes/locks.ts";
import { findIn } from "@/lib/search/device-find.ts";
import { createWordIndex } from "@/lib/search/word-index.ts";
import { note } from "../../helpers.ts";

const LOCKED = note("topics/teeth.md", "# Notes\n\nDr. Osei looks at the molar.", {
  title: "Teeth",
});
const OPEN = note("topics/health-log.md", "# Visits\n\nBooked the dentist.", {
  title: "Health log",
});

function setup() {
  const index = createWordIndex();
  index.sync([LOCKED, OPEN]);
  const near = { hash: "h", vec: Int8Array.from([100, 0]) };
  return { index, vectors: new Map(index.entries().map(({ id }) => [id, near])) };
}

beforeEach(() => void setPrivateWords(["Dr. Osei"]));
afterEach(() => void setPrivateWords(null));

describe("a locked note in Search on this device", () => {
  it("shows for its own words, with no line of its text and no answer", () => {
    const { index } = setup();
    const { notes, answer } = findIn(index, "molar", new Map(), null);
    expect(notes).toEqual([{ path: LOCKED.path, title: "Teeth", locked: true, sub: "" }]);
    expect(answer).toBeNull();
  });

  it("never joins by meaning, and brings no other note in by meaning", () => {
    const { index, vectors } = setup();
    const query = Int8Array.from([100, 0]);
    const paths = [
      findIn(index, "toothache", vectors, query),
      findIn(index, "molar", vectors, null),
    ].map(({ notes }) => notes.map(({ path }) => path));
    expect(paths).toEqual([[OPEN.path], [LOCKED.path]]);
  });
});
