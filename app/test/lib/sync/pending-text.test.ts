// @vitest-environment node
import { describe, expect, it } from "vitest";
import { pendingText } from "@/lib/sync/pending-text.ts";
import { note } from "../../helpers.ts";

const GOAL = "goals/squat-more.md";
const MINE = { path: GOAL, title: "Squat more", areas: ["fitness"] };
const SLEEP = { path: "goals/sleep-well.md", title: "Sleep well", areas: ["health"] };
const TIE = { path: GOAL, to: SLEEP.path, ends: [MINE, SLEEP] };

function item(kind: string, payload: unknown) {
  return { id: "1f2e3d4c", kind, payload, created_at: "2026-11-05T12:00:00.000Z" };
}

function textOf(kind: string, payload: unknown) {
  return pendingText(item(kind, payload));
}

describe("the words of a waiting change to a goal", () => {
  it.each([
    ["goal", { type: "Goal", title: "Squat more", areas: [] }, "New goal: Squat more"],
    ["decline-idea", { id: "0a1b2c3d:aaaaaa:0" }, "Idea declined"],
    ["goal-fields", { path: GOAL, base: "5d41402a", why: "Feel strong" }, "Goal edited"],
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
    expect(textOf("done", { ref: "projects/gym.md::Buy a belt" })).toBe("Done: Buy a belt");
  });
});

const HEALTH = "areas/health.md";
const known = [note(HEALTH, "", { title: "Health" })];

describe("the words of a waiting change to a to-do or a note", () => {
  it.each([
    ["done", { ref: "areas/health.md::Book the dentist" }, "Done: Book the dentist"],
    ["move", { ref: "areas/health.md::Book [the dentist](x.md)" }, "Moved: Book the dentist"],
    ["drop", { ref: "areas/health.md::Book the dentist" }, "Deleted: Book the dentist"],
    ["reopen", { ref: "areas/health.md::Book the dentist" }, "Not done: Book the dentist"],
    ["edit-todo", { ref: "areas/health.md::Book it", text: "Call" }, "To-do edit: Book it"],
    ["edit", { path: HEALTH, body: "", base: "" }, "Edited: Health"],
    ["edit", { path: HEALTH, body: "", base: "", title: "Wellness" }, "Edited: Wellness"],
    ["done", { ref: HEALTH }, "Done: Health"],
    ["note-entry", { path: HEALTH, text: "Slept well" }, "Note: Health"],
    ["person", { name: "Imani Clarke" }, "Person: Imani Clarke"],
  ])("%s %o reads %s", (kind, payload, words) => {
    expect(pendingText(item(kind, payload), known)).toBe(words);
  });

  it.each([
    ["edit", { path: "areas/money.md", body: "", base: "" }, "Edited: a note"],
    ["done", { ref: "events/checkup.md" }, "Done: a note"],
    ["sort", { path: "inbox/2026-11-05-1200-call.md", when: "today" }, "Sort"],
  ])("%s of a note this device does not have reads plain words", (kind, payload, words) => {
    expect(pendingText(item(kind, payload), known)).toBe(words);
  });
});
