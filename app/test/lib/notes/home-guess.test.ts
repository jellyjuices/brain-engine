// @vitest-environment node
import { describe, expect, it } from "vitest";
import { bestHome, goalGuesses, homeGuesses } from "@/lib/notes/home-guess.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { note } from "../../helpers.ts";

const depot = note("places/depot.md", "", { title: "Depot", type: "Place" });
const riley = note("people/riley-chen.md", "", { title: "Riley Chen", type: "Person" });
const terms = note("resources/terms.md", "", { title: "Terms", type: "Note", tags: ["contracts"] });
const notes = [depot, riley, terms];

describe("homeGuesses", () => {
  it("offers subjects named in the text, then tags, by first name for a person", () => {
    const guesses = homeGuesses(notes, "call Riley about the depot contracts fri ");
    expect(guesses.map((g) => [g.kind, g.title])).toEqual([
      ["subject", "Depot"],
      ["subject", "Riley Chen"],
      ["tag", "contracts"],
    ]);
  });

  it.each([
    ["a name inside another word", "depotic class"],
    ["text too short to guess", "de"],
    ["a note that is not a subject", "read the terms"],
  ])("offers nothing for %s", (_, text) => {
    expect(homeGuesses(notes, text)).toEqual([]);
  });
});

describe("homeGuesses with no name in the text", () => {
  const machines = note(
    "topics/machines.md",
    "# Notes\n\n- 2026-10-02 · The gear skips on the big cog\n- 2026-10-09 · New valve levers live in the toolbox\n- 2026-10-20 · Pump the valve to 80 psi before a long run\n",
    { title: "Machines", type: "Topic" },
  );

  it("offers the subject whose lines share the words", () => {
    const guesses = homeGuesses([...notes, machines], "pump the valve and oil the gear ");
    expect(guesses.map((g) => g.title)).toEqual(["Machines"]);
  });

  it("offers nothing when only one word is shared", () => {
    expect(homeGuesses([...notes, machines], "buy a valve today ")).toEqual([]);
  });

  it("ignores the word still being typed", () => {
    expect(homeGuesses(notes, "pay the depo")).toEqual([]);
    expect(homeGuesses(notes, "pay the depot")).toEqual([]);
    expect(homeGuesses(notes, "pay the depot ").map((g) => g.title)).toEqual(["Depot"]);
  });

  it("offers a person whose name has two letters", () => {
    const al = note("people/al.md", "", { title: "Al", type: "Person" });
    expect(homeGuesses([al], "ask al about the plan ").map((g) => g.title)).toEqual(["Al"]);
  });

  it("ignores a name of one letter", () => {
    const q = note("people/q.md", "", { title: "Q", type: "Person" });
    expect(homeGuesses([q], "ask q about the plan ")).toEqual([]);
  });
});

describe("bestHome", () => {
  it("picks the first subject the text names", () => {
    expect(bestHome(notes, "pay the Depot fee")?.path).toBe("places/depot.md");
  });
});

describe("goalGuesses", () => {
  function goal(path: string, title: string, meta: Record<string, unknown> = {}) {
    return note(path, "", { title, type: "Goal", meta });
  }
  const run = goal("goals/run.md", "Run 10 km");
  function titles(found: StoredNote[], text: string) {
    return goalGuesses(found, text).map((g) => g.title);
  }

  it("offers an active goal the text names, and not as a place to save", () => {
    expect(titles([run], "buy shoes to run 10 km ")).toEqual(["Run 10 km"]);
    expect(homeGuesses([run], "buy shoes to run 10 km ")).toEqual([]);
  });

  it("offers nothing while the last word of the name is still being typed", () => {
    expect(titles([run], "buy shoes to run 10 km")).toEqual([]);
  });

  it.each(["paused", "done", "archived", "later"])("never offers a %s goal", (status) => {
    const stopped = goal("goals/run.md", "Run 10 km", { status });
    expect(titles([stopped], "train to run 10 km ")).toEqual([]);
  });

  it("offers a goal whose pause has ended", () => {
    const back = goal("goals/run.md", "Run 10 km", { status: "paused", back: "2000-01-01" });
    expect(titles([back], "train to run 10 km ")).toEqual(["Run 10 km"]);
  });

  it("offers at most three goals, also with a two-letter name", () => {
    const many = ["Al", "Bo", "Cy", "Di"].map((name) => goal(`goals/${name}.md`, name));
    expect(titles(many, "help al bo cy di ")).toHaveLength(3);
  });
});
