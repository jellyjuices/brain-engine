import "fake-indexeddb/auto";
import { screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { fakeTimeouts, unlockTestVault } from "../../helpers.ts";
import {
  endIntakeTest,
  fakeIntakeServer,
  heading,
  intakeStep,
  openSetup,
  startIntakeTest,
} from "./intake-server.tsx";

const words = copy.setup;
const ANSWER_WAIT_MS = 130_000;

beforeAll(unlockTestVault);
beforeEach(startIntakeTest);
afterEach(endIntakeTest);

async function openChat() {
  const server = fakeIntakeServer({ kind: "claude", name: "Claude" });
  const { tap } = openSetup();
  expect(await screen.findByText(words.intakeText("Claude"))).toBeVisible();
  await tap(words.next);
  expect(await heading(words.chat)).toHaveFocus();
  return { server, tap };
}

describe("the first intake with Claude", () => {
  it("an answer from the chat ends the part, and the last page points to the chat", async () => {
    const { server, tap } = await openChat();
    expect(screen.getByText(words.chatLine)).toBeVisible();
    server.answers = 2;

    await tap(words.chatNext);

    expect(await heading(words.intakeDone)).toHaveFocus();
    expect(screen.getByText(words.againClaudeHint)).toBeVisible();
    expect(intakeStep()).toBe("Intake. Done");
  });

  it("with no answer in 2 minutes, says so, and Skip goes to the next part", async () => {
    await openChat();
    const user = fakeTimeouts();
    await user.click(screen.getByRole("button", { name: words.chatNext }));

    await vi.advanceTimersByTimeAsync(ANSWER_WAIT_MS);

    expect(await heading(words.chatSilent)).toBeVisible();
    expect(screen.getByRole("button", { name: words.agent.checkAgain })).toBeEnabled();
    await user.click(screen.getByRole("button", { name: words.skip }));
    expect(await heading(words.devices)).toBeVisible();
    expect(intakeStep()).toBe(`Intake. ${copy.states.stepLater}`);
  });
});
