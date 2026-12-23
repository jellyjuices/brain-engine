// @vitest-environment node
import { describe, expect, it } from "vitest";
import type { GoalRow, GoalTarget } from "@shared/todos/index.ts";
import {
  draftOf,
  rebasedDraft,
  sameDraft,
  targetRequest,
  type TargetDraft,
} from "@/lib/notes/target-draft.ts";

const GOAL = "goals/get-jacked.md";

function squat(...rows: GoalRow[]): GoalTarget {
  return { text: "Squat", done: false, path: GOAL, goal: GOAL, rows };
}

function open(text: string): GoalRow {
  return { text, done: false };
}

const ticked: GoalRow = { text: "275 lb × 8", done: true, doneAt: "2026-10-18" };
const saved = squat(ticked, open("285 lb × 8"), open("295 lb × 8"));

function typed(change: (draft: TargetDraft) => TargetDraft): TargetDraft {
  return change(draftOf(saved));
}

describe("the write for a target", () => {
  it("sends the old words of each part that had words, and leaves ticked rows out", () => {
    const draft = typed(({ rows, ...rest }) => ({
      ...rest,
      text: " Back squat ",
      rows: [{ ...rows[0]!, text: "290 lb × 8" }, rows[1]!, { id: "new", text: "300 lb × 5" }],
    }));
    expect(targetRequest(GOAL, draft)).toEqual({
      path: GOAL,
      text: "Back squat",
      was: "Squat",
      rows: [
        { text: "290 lb × 8", was: "285 lb × 8" },
        { text: "295 lb × 8", was: "295 lb × 8" },
        { text: "300 lb × 5" },
      ],
    });
  });

  it("sends the name and the rows in the words that the home server saves", () => {
    const rows = [{ id: "a", text: "60 kg · 5 times" }];
    expect(targetRequest(GOAL, { text: "Bench press · 3 sets", rows })).toEqual({
      path: GOAL,
      text: "Bench press - 3 sets",
      rows: [{ text: "60 kg - 5 times" }],
    });
  });

  it("drops empty rows, and has no old words for a new target", () => {
    const draft = { text: "Squat", rows: [{ id: "a", text: "  " }] };
    expect(targetRequest(GOAL, draft)).toEqual({ path: GOAL, text: "Squat", rows: [] });
  });
});

describe("a form with nothing new", () => {
  it("is the same when only an empty row was added", () => {
    const draft = typed((old) => ({ ...old, rows: [...old.rows, { id: "new", text: "" }] }));
    expect(sameDraft(draftOf(saved), draft)).toBe(true);
  });

  it("is not the same when a row is gone", () => {
    const draft = typed((old) => ({ ...old, rows: old.rows.slice(1) }));
    expect(sameDraft(draftOf(saved), draft)).toBe(false);
  });
});

describe("typed words after the goal changed on the home server", () => {
  function sentAfter(draft: TargetDraft, after: GoalTarget | undefined) {
    return targetRequest(GOAL, rebasedDraft(draft, saved, after));
  }

  it("keeps a changed row as a new row when the old row is gone", () => {
    const draft = typed((old) => ({
      ...old,
      rows: [{ ...old.rows[0]!, text: "290 lb × 8" }, old.rows[1]!],
    }));
    expect(sentAfter(draft, squat(open("295 lb × 8")))).toEqual({
      path: GOAL,
      text: "Squat",
      was: "Squat",
      rows: [{ text: "290 lb × 8" }, { text: "295 lb × 8", was: "295 lb × 8" }],
    });
  });

  it("drops a row the owner did not change when it was ticked in the meantime", () => {
    const after = squat({ ...ticked, text: "285 lb × 8" }, open("295 lb × 8"));
    expect(sentAfter(draftOf(saved), after)).toMatchObject({
      rows: [{ text: "295 lb × 8", was: "295 lb × 8" }],
    });
  });

  it("takes in a row that was added in the meantime, so the save does not delete it", () => {
    const after = squat(open("285 lb × 8"), open("295 lb × 8"), open("315 lb × 1"));
    expect(sentAfter(draftOf(saved), after)).toMatchObject({
      rows: [{ was: "285 lb × 8" }, { was: "295 lb × 8" }, { was: "315 lb × 1" }],
    });
  });

  it("becomes a new target when the target is gone", () => {
    expect(sentAfter(draftOf(saved), undefined)).toEqual({
      path: GOAL,
      text: "Squat",
      rows: [{ text: "285 lb × 8" }, { text: "295 lb × 8" }],
    });
  });
});
