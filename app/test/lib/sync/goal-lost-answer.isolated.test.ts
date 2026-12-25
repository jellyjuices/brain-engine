import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { queueCrossOff, queueTargets } from "@/lib/sync/goal-writes.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  CHANGED,
  fields,
  GOAL,
  loseAnswer,
  open,
  refuse,
  reply,
  serve,
  target,
  ticked,
  tie,
  type Case,
} from "./lost-answer-setup.ts";

beforeAll(unlockTestVault);

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["Date"], now: new Date("2026-11-05T12:00:00") });
  registerWrites();
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

const SAVED: Case[] = [
  {
    name: "a pause",
    write: () => fields({ status: "paused", back: "2026-12-01" }),
    refusal: [409, CHANGED],
    goal: { state: "paused", status: "paused", back: "2026-12-01" },
  },
  {
    name: "a new name with a dot",
    write: () => fields({ title: "Hike · far", was: { title: "Sample goal" } }),
    refusal: [409, CHANGED],
    goal: { title: "Hike - far" },
  },
  {
    name: "a tick on a row",
    write: () => queueCrossOff({ path: GOAL, text: "Squat", row: "285 lb" }),
    refusal: [400, 'No open row matches "285 lb" in "Squat".'],
    goal: { targets: [target(open("Squat"), [ticked("285 lb"), open("295 lb")])] },
  },
  {
    name: "a tick on a target",
    write: () => queueCrossOff({ path: GOAL, text: "Squat" }),
    refusal: [400, 'No open target matches "Squat".'],
    goal: { targets: [target(ticked("Squat"))] },
  },
  {
    name: "a new target",
    write: () => queueTargets({ path: GOAL, text: "Bench", rows: [{ text: "225 lb" }] }),
    refusal: [400, 'This goal already has a target "Bench".'],
    goal: { targets: [target(open("Bench"), [open("225 lb")])] },
  },
  {
    name: "a new name for a target",
    write: () => queueTargets({ path: GOAL, text: "Back squat", was: "Squat", rows: [] }),
    refusal: [400, 'No target matches "Squat".'],
    goal: { targets: [target(open("Back squat"), [ticked("275 lb")])] },
  },
  {
    name: "a deleted target",
    write: () => queueTargets({ path: GOAL, was: "Squat", remove: true }),
    refusal: [400, 'No target matches "Squat".'],
    goal: { targets: [] },
  },
  {
    name: "a link that is taken off",
    write: () => tie("none"),
    refusal: [404, "No note at goals/sleep-well.md."],
    goal: { ties: [] },
  },
];

const REFUSED: Case[] = [
  {
    name: "a pause when the goal is active on the home server",
    write: () => fields({ status: "paused", back: "2026-12-01", was: { status: "done" } }),
    refusal: [409, CHANGED],
    goal: {},
  },
  {
    name: "a pause when the goal is paused to another day",
    write: () => fields({ status: "paused", back: "2026-12-01" }),
    refusal: [409, CHANGED],
    goal: { state: "paused", back: "2027-01-01" },
  },
  {
    name: "a tick on a row that is still open",
    write: () => queueCrossOff({ path: GOAL, text: "Squat", row: "285 lb" }),
    refusal: [400, '2 open rows read "285 lb" in "Squat".'],
    goal: { targets: [target(open("Squat"), [ticked("285 lb"), open("285 lb")])] },
  },
  {
    name: "a tick on a row that was ticked on an older day",
    write: () => queueCrossOff({ path: GOAL, text: "Squat", row: "285 lb" }),
    refusal: [400, 'No open row matches "285 lb" in "Squat".'],
    goal: { targets: [target(open("Squat"), [ticked("285 lb", "2026-10-01")])] },
  },
  {
    name: "a new target when the goal has one with other rows",
    write: () => queueTargets({ path: GOAL, text: "Bench", rows: [{ text: "225 lb" }] }),
    refusal: [400, 'This goal already has a target "Bench".'],
    goal: { targets: [target(open("Bench"), [open("185 lb")])] },
  },
  {
    name: "a new name for a target when both names are there",
    write: () => queueTargets({ path: GOAL, text: "Bench", was: "Squat", rows: [] }),
    refusal: [400, 'This goal already has a target "Bench".'],
    goal: { targets: [target(open("Bench")), target(open("Squat"))] },
  },
  {
    name: "a link to a goal that is gone",
    write: () => tie("related"),
    refusal: [404, "No note at goals/sleep-well.md."],
    goal: { ties: [] },
  },
];

async function refusedItems() {
  return (await list()).map((item) => item.refused);
}

describe("a write whose answer was lost", () => {
  it.each(SAVED)("$name counts as saved when the goal has it", async ({ write, refusal, goal }) => {
    const calls = serve(goal, [loseAnswer, refuse(refusal)]);
    const { id } = await write();
    await flush();
    const { sent } = await flush();
    expect([sent, await list(), calls.length]).toEqual([[id], [], 3]);
  });

  it("counts as saved with no words of before, as an older app sent it", async () => {
    serve({ state: "done" }, [refuse([409, CHANGED])]);
    const { id } = await fields({ status: "done", was: undefined });
    expect((await flush()).sent).toEqual([id]);
  });

  it("waits in the queue when the goal cannot be read", async () => {
    serve({}, [refuse([400, "No"])], loseAnswer);
    await queueCrossOff({ path: GOAL, text: "Squat" });
    expect([(await flush()).dropped, await refusedItems()]).toEqual([[], [undefined]]);
  });
});

describe("a real refusal", () => {
  it.each(REFUSED)("$name stays refused", async ({ write, refusal, goal }) => {
    serve(goal, [refuse(refusal)]);
    const { id } = await write();
    expect([(await flush()).dropped, await refusedItems()]).toEqual([[id], [refusal[0]]]);
  });

  it("stays refused when the goal is gone", async () => {
    serve({}, [refuse([404, "No note"])], refuse([404, "No goal"]));
    await queueCrossOff({ path: GOAL, text: "Squat" });
    await flush();
    expect(await refusedItems()).toEqual([404]);
  });
});

it("a write that works the first time reads nothing", async () => {
  const calls = serve({}, [() => reply(200, { line: "Done" })]);
  await queueCrossOff({ path: GOAL, text: "Squat" });
  await flush();
  expect(calls).toEqual(["/api/cross-off"]);
});
