import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { extractLinks, resolveLink } from "../shared/links/index.ts";
import { readNote } from "../src/core/files.ts";
import { makeBrain } from "./fixture.ts";

const FROM = "projects/garden-shed.md";

const TARGETS = [
  { name: "a link to another folder", target: "../people/robin-lee.md", path: "people/robin-lee.md" },
  { name: "a link beside the note", target: "fence.md", path: "projects/fence.md" },
  { name: "a link with an anchor", target: "../people/robin-lee.md#Notes", path: "people/robin-lee.md" },
  { name: "an encoded space", target: "../people/robin%20lee.md", path: "people/robin lee.md" },
  { name: "a link that starts at the brain folder", target: "/people/robin-lee.md", path: "people/robin-lee.md" },
  { name: "a link that climbs above the brain folder", target: "../../people/robin-lee.md", path: "people/robin-lee.md" },
  { name: "a bad escape", target: "../people/100%.md", path: "people/100%.md" },
  { name: "a web address", target: "https://example.com/a.md", path: null },
  { name: "a scheme with a sign in it", target: "git+ssh://example.com/a.md", path: null },
  { name: "a web address with no scheme", target: "//example.com/a.md", path: null },
  { name: "an anchor in the same note", target: "#Notes", path: null },
];

for (const c of TARGETS) {
  test(`${c.name} resolves to ${c.path}`, () => {
    assert.equal(resolveLink(FROM, c.target), c.path);
  });
}

test("every note link in a body comes out in order, and web links stay out", () => {
  const body = "Ask [Robin](../people/robin-lee.md) about [prices](https://example.com) for the [fence](fence.md).";
  assert.deepEqual(extractLinks(FROM, body), ["people/robin-lee.md", "projects/fence.md"]);
});

test("a note with a bad escape in a link still loads", () => {
  const root = makeBrain();
  mkdirSync(join(root, "projects"), { recursive: true });
  writeFileSync(join(root, FROM), "---\ntype: Project\ntitle: Garden shed\n---\n\nSee [the plan](../things/100%.md).\n");
  assert.deepEqual(readNote(root, FROM).links, ["things/100%.md"]);
});
