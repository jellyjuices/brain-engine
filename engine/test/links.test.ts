import { test } from "node:test";
import assert from "node:assert/strict";
import { extractLinks, resolveLink } from "../shared/links/index.ts";

test("a link resolves from the note's folder", () => {
  assert.equal(resolveLink("areas/a.md", "../people/sam.md"), "people/sam.md");
});

test("an anchor is cut", () => {
  assert.equal(resolveLink("areas/a.md", "b.md#part"), "areas/b.md");
});

test("a URL, an anchor and a // target give null", () => {
  assert.equal(resolveLink("a.md", "https://x.com"), null);
  assert.equal(resolveLink("a.md", "#top"), null);
  assert.equal(resolveLink("a.md", "//host/x"), null);
});

test("a leading slash is from the root", () => {
  assert.equal(resolveLink("areas/a.md", "/people/sam.md"), "people/sam.md");
});

test("a top level note resolves a sibling", () => {
  assert.equal(resolveLink("a.md", "b.md"), "b.md");
});

test("extra .. above the root are dropped", () => {
  assert.equal(resolveLink("a.md", "../../b.md"), "b.md");
});

test("a bad escape does not throw", () => {
  assert.equal(resolveLink("a.md", "x%E0%A4%A.md"), "x%E0%A4%A.md");
});

test("extractLinks returns every resolved link and skips URLs", () => {
  const body = "[Sam](../people/sam.md) [web](https://x.com) [](b.md) [t](#top)";
  assert.deepEqual(extractLinks("areas/a.md", body), ["people/sam.md", "areas/b.md"]);
});
