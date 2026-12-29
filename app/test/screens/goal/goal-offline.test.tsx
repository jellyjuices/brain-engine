import "fake-indexeddb/auto";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { list } from "@/lib/sync/outbox.ts";
import { tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";
import { endGoalTest, GOAL, openGoal, openSheetWith, startGoalServer } from "./goal-setup.tsx";

const words = copy.goals;

beforeAll(unlockTestVault);

afterEach(endGoalTest);

async function openOffline() {
  const server = await startGoalServer(SAMPLE_GOAL);
  openGoal();
  await screen.findByRole("heading", { level: 1 });
  server.offline = true;
  return userEvent.setup({ delay: null });
}

async function tick(user: ReturnType<typeof userEvent.setup>, name: string) {
  const box = await screen.findByRole("checkbox", { name });
  await vi.waitFor(() => expect(document.body.style.pointerEvents).not.toBe("none"));
  await user.click(box);
}

async function lastWrite(kind: string) {
  return vi.waitFor(async () => {
    const item = (await list()).filter((one) => one.kind === kind).at(-1);
    expect(item).toBeDefined();
    return item?.payload;
  });
}

describe("a tick on a row that waits on this device", () => {
  it("a new target carries the words that the home server saves", async () => {
    const user = await openOffline();
    await openSheetWith(user, words.addTarget);
    await user.type(
      screen.getByRole("textbox", { name: words.target.name }),
      "Bench press · 3 sets{Enter}",
    );
    await user.keyboard("225 lb · 5 times");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await tick(user, "225 lb - 5 times");
    expect(await lastWrite("cross-off")).toEqual({
      path: GOAL,
      text: "Bench press - 3 sets",
      row: "225 lb - 5 times",
    });
  });

  it("a new to-do with a day word carries the words that the home server saves", async () => {
    const user = await openOffline();
    await openSheetWith(user, words.todoSheet.title);
    await user.type(
      screen.getByRole("textbox", { name: words.todoSheet.label }),
      "Friday: buy a lifting belt{Enter}",
    );
    await tick(user, "buy a lifting belt");
    expect(await lastWrite("done")).toEqual({ ref: `${GOAL}::buy a lifting belt` });
  });

  it("a to-do with new words carries the new words", async () => {
    const user = await openOffline();
    await openSheetWith(user, "Pack a sample bag");
    await tapWhenReady(user, copy.common.edit);
    const field = await screen.findByRole("textbox", { name: copy.notes.editTitle });
    typeInto(field, "Pack a small bag");
    await tapWhenReady(user, copy.common.save);
    await tick(user, "Pack a small bag");
    expect(await lastWrite("done")).toEqual({ ref: `${GOAL}::Pack a small bag` });
  });
});
