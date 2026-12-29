import "fake-indexeddb/auto";
import { cleanup, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { DRAFT_MS } from "@/lib/storage/drafts.ts";
import type { AgentRead } from "@/lib/sync/agent-api.ts";
import { fakeTimeouts, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import {
  endIntakeTest,
  fakeIntakeServer,
  heading,
  intakeStep,
  LIFE,
  openSetup,
  startIntakeTest,
  WORK,
} from "./intake-server.tsx";

const words = copy.setup;
const HARD = "Some days I want to die.";
const LOCAL: Partial<AgentRead> = { kind: "local", name: "gemma-4-12b" };

beforeAll(unlockTestVault);
beforeEach(startIntakeTest);
afterEach(endIntakeTest);

describe("the first intake", () => {
  it.each([
    ["work", words.work, WORK[0]!],
    ["self", words.life, LIFE[0]!],
  ])("the pick sends the track %s and asks its first question", async (track, pick, first) => {
    const server = fakeIntakeServer();
    const { tap } = openSetup();
    await tap(new RegExp(pick));
    expect(await heading(first)).toBeVisible();
    await vi.waitFor(() => expect(server.tracks).toEqual([track]));
  });

  it("stops once after 3 answers, and Keep going asks the next question to the end", async () => {
    fakeIntakeServer();
    const { tap, answer } = openSetup();
    await tap(new RegExp(words.work));
    await answer(WORK[0]!);
    await answer(WORK[1]!);
    await answer(WORK[2]!);
    expect(await heading(words.saved(3))).toBeVisible();
    expect(screen.getByText(words.enough)).toBeVisible();

    await tap(copy.intake.keepGoing);
    await answer(WORK[3]!);

    expect(await heading(words.saved(4))).toBeVisible();
    expect(screen.queryByRole("button", { name: copy.intake.keepGoing })).toBeNull();
  });

  it("with no answer, Finish goes to the next part and leaves Intake for later", async () => {
    const server = fakeIntakeServer();
    const { tap } = openSetup();
    await tap(new RegExp(words.work));
    await heading(WORK[0]!);
    await tap(copy.common.done);
    expect(await heading(words.noneSaved)).toBeVisible();

    await tap(words.finish);

    expect(await heading(words.devices)).toHaveFocus();
    expect(intakeStep()).toBe(`Intake. ${copy.states.stepLater}`);
    expect(server.setup.skipped).toEqual(["agent", "intake"]);
  });

  it.each<[string, Partial<AgentRead>, boolean, string]>([
    ["a local model", LOCAL, true, words.inboxHint("gemma-4-12b")],
    ["a local model with AI off", LOCAL, false, words.readLater],
    ["another app", { kind: "other", name: "Your AI app" }, true, words.readLater],
    ["no agent", {}, true, words.readLater],
  ])("one answer with %s ends the part, and the row shows it as done", async (...row) => {
    const [, agent, ai, line] = row;
    Object.assign(fakeIntakeServer(agent), { ai, address: "brain.otter-lane.workers.dev" });
    const { tap, answer } = openSetup();
    await tap(new RegExp(words.work));
    await answer(WORK[0]!);
    await heading(WORK[1]!);
    expect(intakeStep()).toBe(`Intake. ${copy.states.stepCurrent}`);
    await tap(copy.common.done);
    await tap(words.finish);
    expect(await heading(words.intakeDone)).toHaveFocus();
    expect(screen.getByText(line)).toBeVisible();
    expect(intakeStep()).toBe("Intake. Done");
  });
});

describe("the first intake, when the owner leaves in the middle", () => {
  it("opens again at the same question, with its words and the answers so far", async () => {
    fakeIntakeServer();
    const { tap, answer } = openSetup();
    await tap(new RegExp(words.work));
    await answer(WORK[0]!);
    await heading(WORK[1]!);
    fakeTimeouts();
    typeInto(screen.getByLabelText(copy.intake.answer), "Priya and Tom");
    await vi.advanceTimersByTimeAsync(DRAFT_MS);
    vi.useRealTimers();
    cleanup();

    openSetup();

    expect(await heading(WORK[1]!)).toBeVisible();
    expect(screen.getByLabelText(copy.intake.answer)).toHaveTextContent("Priya and Tom");
  });

  it("a hard answer opens the care screen, and back shows the next question", async () => {
    fakeIntakeServer();
    const { tap, answer } = openSetup();
    await tap(new RegExp(words.work));
    await answer(WORK[0]!, HARD);
    await heading(copy.care.title);

    await tap(copy.common.back);

    expect(await heading(WORK[1]!)).toBeVisible();
    expect(location.pathname).toBe("/setup");
    await tap(copy.common.done);
    expect(await heading(words.saved(1))).toBeVisible();
  });

  it("a hard answer that lands while the setup opens again counts, and is not asked again", async () => {
    const server = fakeIntakeServer();
    const { tap, answer } = openSetup();
    await tap(new RegExp(words.work));
    await heading(WORK[0]!);
    const landSave = server.hold("/api/intake/save");
    await answer(WORK[0]!, HARD);
    await heading(copy.care.title);
    const openAgain = server.hold("/api/setup");
    await tap(copy.common.back);
    await screen.findByText(copy.setup.title);
    landSave();
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));

    openAgain();

    expect(await heading(WORK[1]!)).toBeVisible();
    await tap(copy.common.done);
    expect(await heading(words.saved(1))).toBeVisible();
  });

  it("a stopped home server says so, and Try again asks the first question", async () => {
    const server = fakeIntakeServer();
    server.questionsAway = true;
    const { tap } = openSetup();
    await tap(new RegExp(words.work));
    expect(await screen.findByText(copy.common.noServer)).toBeVisible();
    server.questionsAway = false;

    await tap(copy.common.tryAgain);

    expect(await heading(WORK[0]!)).toBeVisible();
  });
});
