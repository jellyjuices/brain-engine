import assert from "node:assert/strict";
import { test } from "node:test";
import { extractLinks, resolveLink } from "../shared/links/index.ts";
import { ruleTags } from "../src/capture/actions.ts";
import { valuesIn } from "../src/core/job-template.ts";
import { type Note } from "../src/core/notes.ts";
import { type Schema } from "../src/core/schema.ts";
import { linkKnownNames } from "../src/intake/intake-end.ts";
import { subjectsNamed } from "../shared/sort/names.ts";
import { slugify } from "../src/core/files.ts";
import { outsideLinks } from "../shared/outside.ts";

test("resolveLink gives the path from the root, or null for a link that leaves the brain", () => {
  const links = [
    ["areas/a.md", "../people/sam.md", "people/sam.md"],
    ["areas/a.md", "b.md#part", "areas/b.md"],
    ["areas/a.md", "/people/sam.md", "people/sam.md"],
    ["a.md", "b.md", "b.md"],
    ["a.md", "../../b.md", "b.md"],
    ["a.md", "x%E0%A4%A.md", "x%E0%A4%A.md"],
    ["a.md", "https://x.com", null],
    ["a.md", "#top", null],
    ["a.md", "//host/x", null],
  ] as const;
  assert.deepEqual(links.map(([from, to]) => [from, to, resolveLink(from, to)]), links);
});

test("extractLinks returns every resolved link and skips URLs", () => {
  const body = "[Sam](../people/sam.md) [web](https://x.com) [](b.md) [t](#top)";
  assert.deepEqual(extractLinks("areas/a.md", body), ["people/sam.md", "areas/b.md"]);
});

test("outsideLinks finds the links of each known host, Markdown or bare, once each", () => {
  const text = "[File](https://figma.com/file/1) [Thread](https://app.slack.com/archives/C1) [Call](https://meet.google.com/abc) https://calendar.google.com/e?eid=a and https://figma.com/file/1 and https://figma.com/file/2).";
  assert.deepEqual(outsideLinks(text).map((l) => [l.tool, l.title, l.url]), [
    ["figma", "File", "https://figma.com/file/1"],
    ["slack", "Thread", "https://app.slack.com/archives/C1"],
    ["meet", "Call", "https://meet.google.com/abc"],
    ["calendar", "calendar.google.com", "https://calendar.google.com/e?eid=a"],
    ["figma", "figma.com", "https://figma.com/file/2"],
  ]);
});

test("outsideLinks leaves out an unknown host and a name that only ends like a known one", () => {
  assert.deepEqual(outsideLinks("https://notfigma.com/file https://github.com/repo"), []);
});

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

const SLUGS = [
  { name: "keeps Japanese letters", pairs: [["日本語の勉強", "日本語の勉強"], ["がっこう ぱん", "がっこう-ぱん"], ["東京 旅行 2027", "東京-旅行-2027"]] },
  { name: "folds Latin accents", pairs: [["Canción de la Mañana", "cancion-de-la-manana"], ["Crème brûlée", "creme-brulee"]] },
  { name: "keeps mixed scripts", pairs: [["Tokyo 東京 trip", "tokyo-東京-trip"], ["Привет, мир", "привет-мир"]] },
  { name: "falls back to note when no letter or digit is left", pairs: [["🎉🎉", "note"], ["  --  ", "note"]] },
];

for (const c of SLUGS) {
  test(`slugify ${c.name}`, () => {
    assert.deepEqual(c.pairs.map(([input]) => [input, slugify(input)]), c.pairs);
  });
}

test("slugify cuts on whole characters", () => {
  const slug = slugify("あ".repeat(100), 10);
  assert.equal(Array.from(slug).length, 10);
});
