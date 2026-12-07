import { test } from "node:test";
import assert from "node:assert/strict";
import { buildDigest, type DigestLine } from "../shared/ask/digest.ts";
import type { FindHit } from "../src/core/search.ts";
import type { Card } from "../src/reports/card.ts";

const makeHit = (path: string, line: number, date: string | null): FindHit => ({
  path,
  title: "Test",
  kind: "card",
  line,
  date,
  done: null,
  snippet: "test",
  score: 1,
});

const makeCard = (): Card => ({
  subject: {
    path: "test.md",
    title: "Test",
    type: "Topic",
    description: "",
    tags: [],
    status: "",
    modified: "2025-01-01",
  },
  todo: [],
  history: [],
  relations: [],
  related: [],
  mentions: [],
});

test("buildDigest keeps up to 8 dated lines, newest first", () => {
  const hits: FindHit[] = Array.from({ length: 10 }, (_, i) =>
    makeHit(`path${i}`, i + 1, `2025-01-0${i + 1}`),
  );
  const card = makeCard();
  const lines = buildDigest(hits, card);
  assert.equal(lines.length, 8);
  assert.equal(lines[0].date, "2025-01-09");
  assert.equal(lines[7].date, "2025-01-02");
  assert.ok(lines.every((l) => "path" in l && "line" in l && "date" in l && "origin" in l));
});

test("buildDigest leaves out hits with no date", () => {
  const hits: FindHit[] = [
    makeHit("a", 1, "2025-01-03"),
    makeHit("b", 2, null),
    makeHit("c", 3, "2025-01-01"),
  ];
  const card = makeCard();
  const lines = buildDigest(hits, card);
  assert.equal(lines.length, 2);
  assert.equal(lines[0].path, "a");
  assert.equal(lines[1].path, "c");
});
