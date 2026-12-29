import "fake-indexeddb/auto";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { sendGoalEdit, startGoalEdit } from "@/lib/flows/goals/edit-goal-flow.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { list } from "@/lib/sync/outbox.ts";
import { unlockTestVault } from "../../../helpers.ts";
import { endGoalTest } from "../../../screens/goal/goal-setup.tsx";
import { fixDate, FIELDS_URL, serveGoal } from "../../../screens/goal/options-setup.tsx";
import { SAMPLE_GOAL } from "../../../screens/goals/goal-fixture.ts";

const { hash } = SAMPLE_GOAL;

beforeAll(unlockTestVault);
beforeEach(fixDate);
afterEach(async () => {
  await endGoalTest();
  stopRouter();
  vi.useRealTimers();
});

it("a second save uses the hash of the first and reads nothing between them", async () => {
  const server = await serveGoal();
  const { first, session } = startGoalEdit(SAMPLE_GOAL, null);
  await sendGoalEdit(session, { ...first, title: "Hike · far" });
  await sendGoalEdit(session, { ...first, title: "Hike · far", why: "See the coast." });
  expect(server.sent(FIELDS_URL)).toEqual([
    expect.objectContaining({ base: hash, title: "Hike · far" }),
    { path: SAMPLE_GOAL.path, base: `${hash}+`, why: "See the coast." },
  ]);
});

it("two saves with no signal wait as one change", async () => {
  const server = await serveGoal();
  server.offline = true;
  const { first, session } = startGoalEdit(SAMPLE_GOAL, null);
  await sendGoalEdit(session, { ...first, title: "Hike far" });
  await sendGoalEdit(session, { ...first, title: "Hike farther", why: "See the coast." });
  expect((await list()).map((item) => item.payload)).toEqual([
    expect.objectContaining({ title: "Hike farther", why: "See the coast." }),
  ]);
});
