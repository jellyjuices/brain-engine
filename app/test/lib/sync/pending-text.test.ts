// @vitest-environment node
import { describe, expect, it } from "vitest";
import { pendingText } from "@/lib/sync/pending-text.ts";

const GOAL = "goals/squat-more.md";
const MINE = { path: GOAL, title: "Squat more", areas: ["fitness"] };
const SLEEP = { path: "goals/sleep-well.md", title: "Sleep well", areas: ["health"] };
const TIE = { path: GOAL, to: SLEEP.path, ends: [MINE, SLEEP] };

function textOf(kind: string, payload: unknown) {
  return pendingText({ id: "1f2e3d4c", kind, payload, created_at: "2026-11-05T12:00:00.000Z" });
}

describe("the words of a waiting change to a goal", () => {
  it.each([
    ["goal", { type: "Goal", title: "Squat more", areas: [] }, "New goal: Squat more"],
    ["decline-idea", { id: "0a1b2c3d:aaaaaa:0" }, "Idea removed"],
    ["goal-fields", { path: GOAL, base: "5d41402a", why: "Feel strong" }, "Goal changed"],
    ["goal-order", { paths: [GOAL, SLEEP.path] }, "Goal moved"],
    ["goal-ties", { ...TIE, kind: "related" }, "Linked to Sleep well"],
    ["goal-ties", { ...TIE, kind: "none" }, "Link removed: Sleep well"],
    ["goal-todo", { text: "Book a coach", into: GOAL }, "Book a coach"],
    ["cross-off", { path: GOAL, text: "Squat 315 lb" }, "Done: Squat 315 lb"],
    ["cross-off", { path: GOAL, text: "Squat", row: "285 lb × 8" }, "Done: Squat: 285 lb × 8"],
    ["targets", { path: GOAL, text: "Squat", rows: [] }, "New target: Squat"],
    ["targets", { path: GOAL, text: "Squat", was: "Lift", rows: [] }, "Edited: Squat"],
    ["targets", { path: GOAL, was: "Squat", remove: true }, "Deleted: Squat"],
  ])("%s %o reads %s", (kind, payload, words) => {
    expect(textOf(kind, payload)).toBe(words);
  });

  it("keeps the words of a to-do that is done", () => {
    expect(textOf("done", { ref: "projects/gym.md::Buy a belt" })).toBe(
      "Done: projects/gym.md::Buy a belt",
    );
  });
});
