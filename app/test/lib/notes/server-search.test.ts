import { expect, it } from "vitest";
import { fromAsk, type AskLine } from "@/lib/notes/server-search.ts";

it("returns lines from a server ask reply", () => {
  const data = {
    card: undefined,
    lines: [{ path: "people/sam-okafor.md", line: 42, date: "2026-11-28" }],
    hits: [
      {
        path: "people/sam-okafor.md",
        title: "Sam Okafor",
        line: 42,
        date: "2026-11-28",
        snippet: "Wants a small party in December",
        score: 1,
      },
    ],
  };
  const result = fromAsk("party", data);
  expect(result.lines).toEqual([
    {
      path: "people/sam-okafor.md",
      line: 42,
      date: "2026-11-28",
      text: "Wants a small party in December",
      title: "Sam Okafor",
    },
  ]);
});

it("normalises whitespace in snippet", () => {
  const data = {
    lines: [{ path: "a.md", line: 1, date: "2026-01-01" }],
    hits: [
      {
        path: "a.md",
        title: "A",
        line: 1,
        date: "2026-01-01",
        snippet: "  hello    world  ",
        score: 1,
      },
    ],
  };
  const result = fromAsk("x", data);
  const lines: AskLine[] = result.lines as unknown as AskLine[];
  const first = lines[0]!;
  expect(first.text).toBe("hello world");
});

it("skips a digest line with no matching hit", () => {
  const data = {
    lines: [{ path: "a.md", line: 1, date: "2026-01-01" }],
    hits: [
      {
        path: "b.md",
        title: "B",
        line: 2,
        date: "2026-01-01",
        snippet: "hi",
        score: 1,
      },
    ],
  };
  const result = fromAsk("x", data);
  expect(result.lines).toEqual([]);
});

it("returns empty lines when data.lines is missing", () => {
  const data = { hits: [] };
  const result = fromAsk("x", data);
  expect(result.lines).toEqual([]);
});

it("returns empty lines when data.lines is not a list", () => {
  const data = { lines: "not a list", hits: [] };
  const result = fromAsk("x", data);
  expect(result.lines).toEqual([]);
});

it("returns no card when data has no card", () => {
  const data = { hits: [] };
  const result = fromAsk("x", data);
  expect(result.card).toBeUndefined();
});

it("returns hits through toHits", () => {
  const data = {
    hits: [{ path: "a.md", title: "A", snippet: "hi", score: 1 }],
  };
  const result = fromAsk("x", data);
  expect(result.hits).toEqual([
    { path: "a.md", title: "A", description: "", snippet: "hi", score: 1 },
  ]);
});

it("includes type from hit when present", () => {
  const data = {
    lines: [{ path: "a.md", line: 1, date: "2026-01-01" }],
    hits: [
      {
        path: "a.md",
        title: "A",
        line: 1,
        date: "2026-01-01",
        snippet: "hi",
        score: 1,
        type: "note",
      },
    ],
  };
  const result = fromAsk("x", data);
  const lines: AskLine[] = result.lines as unknown as AskLine[];
  const first = lines[0]!;
  expect(first.type).toBe("note");
});

it("keeps lines in the order of data.lines", () => {
  const data = {
    lines: [
      { path: "b.md", line: 2, date: "2026-01-02" },
      { path: "a.md", line: 1, date: "2026-01-01" },
    ],
    hits: [
      { path: "a.md", title: "A", line: 1, date: "2026-01-01", snippet: "first", score: 1 },
      { path: "b.md", title: "B", line: 2, date: "2026-01-02", snippet: "second", score: 2 },
    ],
  };
  const result = fromAsk("x", data);
  const lines: AskLine[] = result.lines as unknown as AskLine[];
  const first = lines[0]!;
  const second = lines[1]!;
  expect(first.title).toBe("B");
  expect(second.title).toBe("A");
});
