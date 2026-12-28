import "fake-indexeddb/auto";
import { act, cleanup, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { settleSync, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { drawTimeline, SAM, SAM_NOTE, sent, serveChanges } from "./timeline-setup.tsx";

const SUMMARY = "Sam first wanted a small party. Now Sam is vegetarian.";

function helperIs(helper: string) {
  return { "GET /api/jobs": () => reply(200, { helper, jobs: [] }) };
}

function answers(state: object, start = () => reply(200, { id: "j1" })) {
  return {
    ...helperIs("on"),
    "POST /api/changes/answer": start,
    "GET /api/ask/answer": () => reply(200, state),
  };
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes([SAM_NOTE]);
});

afterEach(async () => {
  await settleSync();
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

async function tapGetAnswer() {
  drawTimeline();
  const button = await screen.findByRole("button", { name: copy.ask.getAnswer });
  vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"], shouldAdvanceTime: true });
  const user = userEvent.setup({ advanceTimers: vi.advanceTimersByTime });
  await user.click(button);
  return user;
}

describe("the summary on the Timeline", () => {
  it("starts on a tap only, waits, then shows the Generated card with no note list", async () => {
    serveChanges(undefined, answers({ state: "done", answer: SUMMARY, cites: [`${SAM}:3`] }));
    await tapGetAnswer();
    expect(await screen.findByText(copy.ask.working)).toBeInTheDocument();
    expect(sent("POST", "/api/changes/answer")).toEqual([{ path: SAM }]);
    await act(() => vi.advanceTimersByTimeAsync(2000));
    expect(await screen.findByText(SUMMARY)).toBeInTheDocument();
    expect(screen.getByText(copy.ask.generated)).toBeInTheDocument();
    expect(screen.queryByText(copy.ask.sources)).toBeNull();
    expect(screen.getByText("Wants a small party.")).toBeInTheDocument();
  });

  it("a failure keeps the lines and Try again starts a new one", async () => {
    serveChanges(
      undefined,
      answers({}, () => reply(409, { error: "Busy" })),
    );
    const user = await tapGetAnswer();
    expect(await screen.findByText(copy.ask.failed)).toBeInTheDocument();
    expect(screen.getByText("Wants a small party.")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: copy.ask.tryAgain }));
    await waitFor(() => expect(sent("POST", "/api/changes/answer")).toHaveLength(2));
  });

  it.each(["off", "not answering"])("has no button when the helper is %s", async (helper) => {
    serveChanges(undefined, helperIs(helper));
    drawTimeline();
    await screen.findByText("Wants a small party.");
    await settleSync();
    expect(screen.queryByRole("button", { name: copy.ask.getAnswer })).toBeNull();
  });

  it("has no button on a Timeline with no lines", async () => {
    serveChanges({ lines: [], since: "", after: 0 }, helperIs("on"));
    drawTimeline();
    await screen.findByText(copy.ask.empty("Sam Okafor"));
    await settleSync();
    expect(screen.queryByRole("button", { name: copy.ask.getAnswer })).toBeNull();
  });
});
