import { test } from "node:test";
import assert from "node:assert/strict";
import { ruleTags } from "../src/capture/actions.ts";
import { valuesIn } from "../src/core/job-template.ts";
import type { Note } from "../src/core/notes.ts";
import type { Schema } from "../src/core/schema.ts";
import { linkKnownNames } from "../src/intake/intake-end.ts";
import { subjectsNamed } from "../shared/sort/names.ts";

const note = (path: string, type: string, title: string) => ({ path, meta: { type, title }, body: "" }) as unknown as Note;

test("a rule word with regex signs matches only itself", () => {
  const schema = { rules: [{ match: ["C++", "a.b"], tags: ["code"] }], tags: new Set(["code"]) } as unknown as Schema;
  assert.deepEqual(ruleTags("Learn c++ today", schema), ["code"]);
  assert.deepEqual(ruleTags("Read a.b", schema), ["code"]);
  assert.deepEqual(ruleTags("Read axb and cc", schema), []);
});

test("a subject name with regex signs matches only itself", () => {
  const subjects = [{ path: "things/a.md", title: "A.B (x)", type: "Thing", aliases: [] }];
  assert.equal(subjectsNamed(subjects, "see a.b (x) now").length, 1);
  assert.equal(subjectsNamed(subjects, "see axb x now").length, 0);
});

test("a known name with regex signs becomes a link", () => {
  const notes = [note("things/cpp.md", "Thing", "C++ (club)")];
  assert.equal(linkKnownNames(notes, "Join C++ (club) soon", "areas/work.md"), "Join [C++ (club)](../things/cpp.md) soon");
  assert.equal(linkKnownNames(notes, "Join Cxx club soon", "areas/work.md"), "Join Cxx club soon");
});

test("a job template keeps its regex signs as plain text", () => {
  assert.equal(valuesIn("a.b(__NODE__)*", "a.b(/n)*")?.NODE, "/n");
  assert.equal(valuesIn("a.b(__NODE__)", "axb(/n)"), undefined);
});
