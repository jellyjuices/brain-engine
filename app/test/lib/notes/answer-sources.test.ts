import { describe, expect, it } from "vitest";
import { answerSources } from "@/lib/notes/answer-sources.ts";
import type { AskLine } from "@/lib/notes/server-search.ts";

const party: AskLine = {
  path: "people/sam-okafor.md",
  line: 12,
  date: "2026-11-28",
  text: "Sam's party is on Saturday December 12.",
  title: "Sam Okafor",
};
const gift: AskLine = {
  path: "people/sam-okafor.md",
  line: 15,
  date: "2026-11-30",
  text: "Sam would like a book on birds.",
  title: "Sam Okafor",
};
const dinner: AskLine = {
  path: "journal/2026-11-29.md",
  line: 3,
  date: "2026-11-29",
  text: "Dinner with Sam and Ana.",
  title: "Journal 2026-11-29",
};
const asked = [party, gift, dinner];

describe("answerSources", () => {
  it("gives the cited lines in cite order", () => {
    expect(answerSources(["journal/2026-11-29.md:3", "people/sam-okafor.md:12"], asked)).toEqual([
      dinner,
      party,
    ]);
  });

  it("gives a line cited twice only once", () => {
    expect(answerSources(["people/sam-okafor.md:15", "people/sam-okafor.md:15"], asked)).toEqual([
      gift,
    ]);
  });

  it("gives null when one cite is not in the asked lines", () => {
    expect(answerSources(["people/sam-okafor.md:12", "people/sam-okafor.md:40"], asked)).toBeNull();
  });
});
