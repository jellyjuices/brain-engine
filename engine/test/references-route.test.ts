import { test } from "node:test";
import assert from "node:assert/strict";
import { appendFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { apiBrain, apiFor } from "./api-helpers.ts";

const ALEX = "../people/alex-sample.md";
const RELATION = `- [Alex Sample](${ALEX}) · member`;
const TODO = `- [ ] Ask about the paint · with [Alex Sample](${ALEX})`;
const BOTH = `- fact · Alex likes blue · re [Alex Sample](${ALEX}) · see [Alex](${ALEX})`;
const INLINE = `Met [Alex Sample](${ALEX}) at the hardware store.`;

function linkedBrain(): string {
  const root = apiBrain();
  writeFileSync(
    join(root, "groups/book-club.md"),
    `---\ntype: Group\ntitle: Book club\n---\n\n# People\n\n${RELATION}\n`,
  );
  writeFileSync(
    join(root, "topics/paint.md"),
    `---\ntype: Topic\ntitle: Paint\n---\n\n# To-dos\n\n${TODO}\n\n# Notes\n\n${BOTH}\n${INLINE}\n`,
  );
  appendFileSync(join(root, "people/alex-sample.md"), `\nSee [Alex Sample](alex-sample.md).\n`);
  return root;
}

const kinds = [
  { path: "people/alex-sample.md", label: "with .md" },
  { path: "people/alex-sample", label: "without .md" },
];

for (const c of kinds) {
  test(`references for a path ${c.label} lists relation, link and inline lines once each, and skips the note's own lines`, async (t) => {
    const api = await apiFor(t, linkedBrain());

    const r = await api.call("GET", `/api/references?path=${encodeURIComponent(c.path)}`);

    assert.equal(r.status, 200);
    assert.deepEqual(r.data, {
      path: "people/alex-sample.md",
      total: 4,
      counts: { relation: 1, link: 2, inline: 1 },
      refs: [
        { path: "groups/book-club.md", line: RELATION, kind: "relation" },
        { path: "topics/paint.md", line: TODO, kind: "link" },
        { path: "topics/paint.md", line: BOTH, kind: "link" },
        { path: "topics/paint.md", line: INLINE, kind: "inline" },
      ],
    });
  });
}

test("references for a note nobody links to is total 0", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/references?path=projects/garden-shed.md");

  assert.deepEqual(r.data, {
    path: "projects/garden-shed.md",
    total: 0,
    counts: { relation: 0, link: 0, inline: 0 },
    refs: [],
  });
});

test("references with no path is 400", async (t) => {
  const api = await apiFor(t);

  const r = await api.call("GET", "/api/references");

  assert.equal(r.status, 400);
  assert.match(r.data.error, /Missing "path"/);
});
