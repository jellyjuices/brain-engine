import { test } from "node:test";
import assert from "node:assert/strict";
import type { Group } from "../shared/groups/index.ts";
import { toSort, toSortCount, type InboxFacts } from "../shared/inbox/index.ts";

const same = (n: InboxFacts) => n;
const group = (over: Partial<Group>): Group =>
  ({
    id: "g1",
    kind: "enrich",
    state: "ready",
    made: "2026-12-08",
    source: { note: "resources/a.md", title: "A" },
    items: [{ kind: "fact", text: "x" }],
    ...over,
  }) as Group;

test("to sort: counts live captures, waiting journals and found groups", () => {
  const notes: InboxFacts[] = [
    { path: "inbox/a.md" },
    { path: "inbox/b.md", status: "deprecated" },
    { path: ".archive/inbox/c.md" },
    { path: "journal/2026-12-08.md", type: "Journal", sorted: false },
    { path: "journal/2026-12-07.md", type: "Journal", sorted: true },
    { path: "projects/x.md" },
  ];
  const t = toSort(notes, same, { groups: [group({})], helperOn: true });
  assert.deepEqual(
    t.captures.map((n) => n.path),
    ["inbox/a.md"],
  );
  assert.equal(t.journals.length, 1);
  assert.equal(t.resources.length, 1);
  assert.equal(toSortCount(t), 3);
});

test("to sort: hidden ids and empty ready groups do not count", () => {
  const notes: InboxFacts[] = [{ path: "journal/2026-12-08.md", type: "Journal", sorted: false }];
  const view = { groups: [group({ id: "g1" }), group({ id: "g2", items: [] })], helperOn: true };
  assert.equal(toSortCount(toSort(notes, same, view, new Set(["g1", "journal/2026-12-08.md"]))), 0);
  assert.equal(toSortCount(toSort(notes, same, null)), 1);
});

test("to sort: a live resource that asks for split counts, shown by the journal rules", () => {
  const notes: InboxFacts[] = [
    { path: "resources/a.md", asks: ["split", "enrich"] },
    { path: "resources/b.md", asks: ["enrich"] },
    { path: "resources/c.md" },
    { path: "resources/d.md", asks: ["split"], status: "deprecated" },
    { path: ".archive/resources/e.md", asks: ["split"] },
    { path: "projects/f.md", asks: ["split"] },
    { path: "resources/g.md", asks: ["split"] },
  ];
  const t = toSort(notes, same, { groups: [], helperOn: false });
  assert.deepEqual(
    t.resourceSplits.map((j) => j.note.path),
    ["resources/a.md", "resources/g.md"],
  );
  assert.equal(toSortCount(t), 2);
  const hidden = toSort(notes, same, null, new Set(["resources/g.md"]));
  assert.deepEqual(
    hidden.resourceSplits.map((j) => j.note.path),
    ["resources/a.md"],
  );
  const empty = group({
    id: "s1",
    kind: "split",
    source: { note: "resources/a.md", title: "A" },
    items: [],
  });
  assert.equal(toSort(notes, same, { groups: [empty], helperOn: true }).resourceSplits.length, 1);
});
