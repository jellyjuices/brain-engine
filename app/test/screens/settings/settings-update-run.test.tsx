import "fake-indexeddb/auto";
import { act, cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { RESTART_SLOW_MS } from "@/screens/settings/home-server.tsx";
import { SettingsScreen } from "@/screens/settings/settings.tsx";
import { RUN_POLL_MS } from "@/screens/settings/use-update.ts";
import { unlockTestVault } from "../../helpers.ts";
import { type Answer, fakeUpdates, NEW, ON_NEW, READY, run, status } from "./update-fake.ts";

const words = copy.settings;
const RESTARTING = status({ ...READY, run: run({ step: "restart" }) });
const DONE = status({
  ...ON_NEW,
  run: run({ step: "app", state: "done", finished: "2126-11-05T15:00:00.000Z" }),
});

beforeAll(unlockTestVault);
beforeEach(() => {
  localStorage.clear();
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout", "setInterval", "clearInterval"] });
});
afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

function pass(ms: number) {
  return act(() => vi.advanceTimersByTimeAsync(ms));
}

async function open(first: Answer) {
  const server = fakeUpdates(first);
  const { unmount } = render(<SettingsScreen />);
  await pass(0);
  return { server, unmount };
}

function doneSteps() {
  const steps = screen.getByRole("list", { name: words.updating(NEW) });
  return within(steps).getAllByText(copy.common.done).length;
}

describe("while the home server updates", () => {
  it("names the step that runs for a screen reader", async () => {
    await open(status({ ...READY, run: run({ step: "install" }) }));
    const working = screen.getByText(words.updateStepNow).closest("li");
    expect(working).toHaveTextContent(words.updateSteps.install);
  });

  it("asks every 3 seconds and moves to the next step", async () => {
    const { server } = await open(status({ ...READY, run: run({ step: "install" }) }));
    server.answerNext(status({ ...READY, run: run({ step: "migrate" }) }));

    await pass(RUN_POLL_MS);

    expect([server.reads(), doneSteps()]).toEqual([2, 2]);
  });

  it("keeps the last step while the home server is away, and goes on when it is back", async () => {
    const { server } = await open(RESTARTING);
    server.answerNext("away");
    await pass(RUN_POLL_MS * 3);
    expect(screen.getByText(words.restartHint)).toBeInTheDocument();
    server.answerNext(DONE);

    await pass(RUN_POLL_MS);

    expect(screen.getByText(words.updated(NEW))).toBeInTheDocument();
  });

  it("keeps the last step when Settings closes and opens while the home server is away", async () => {
    const { server, unmount } = await open(RESTARTING);
    server.answerNext("away");
    unmount();

    render(<SettingsScreen />);
    await pass(0);

    expect(screen.getByText(words.restartHint)).toBeInTheDocument();
  });

  it("says that the restart takes long after 2 minutes", async () => {
    const { server } = await open(RESTARTING);
    server.answerNext("away");
    await pass(RESTART_SLOW_MS - 1);
    expect(screen.queryByText(words.restartSlow)).toBeNull();

    await pass(1);

    expect(screen.getByText(words.restartSlow)).toBeInTheDocument();
  });

  it("does not ask while the page is hidden", async () => {
    const { server } = await open(RESTARTING);
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");

    await pass(RUN_POLL_MS * 3);

    expect(server.reads()).toBe(1);
  });

  it("stops asking when the run ends", async () => {
    const { server } = await open(RESTARTING);
    server.answerNext(DONE);
    await pass(RUN_POLL_MS);

    await pass(RUN_POLL_MS * 5);

    expect(server.reads()).toBe(2);
  });

  it("stops asking when Settings closes", async () => {
    const { server, unmount } = await open(RESTARTING);
    unmount();

    await pass(RUN_POLL_MS * 5);

    expect(server.reads()).toBe(1);
  });

  it("reads once when nothing runs", async () => {
    const { server } = await open(status(READY));

    await pass(RUN_POLL_MS * 5);

    expect(server.reads()).toBe(1);
  });
});
