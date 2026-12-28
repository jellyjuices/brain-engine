import "fake-indexeddb/auto";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import {
  drawTimeline,
  rowOf,
  SAM_CHANGES,
  SAM_NOTE,
  serve,
  serveChanges,
} from "./timeline-setup.tsx";

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
  await putNotes([SAM_NOTE]);
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the Timeline of a subject", () => {
  it("names the subject over the title", async () => {
    serveChanges();
    drawTimeline();
    expect(await screen.findByText("Sam Okafor")).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: copy.ask.timeline })).toBeInTheDocument();
  });

  it("groups the lines by month with a count", async () => {
    serveChanges();
    drawTimeline();
    await screen.findByText("Sam is now vegetarian.");
    const months = screen.getAllByRole("heading", { level: 2 });
    expect(months.map((m) => m.textContent)).toEqual(["December 20262", "November 20262"]);
  });

  it.each([
    ["Sam is now vegetarian.", "Helper"],
    ["New address", "File"],
    ["Wants a small party.", "You"],
  ])("says who wrote %s", async (title, origin) => {
    serveChanges();
    drawTimeline();
    await screen.findByText(title);
    expect(within(rowOf(title)).getByText(origin)).toBeInTheDocument();
  });

  it("counts and marks the lines after the owner's last line", async () => {
    serveChanges();
    drawTimeline();
    expect(await screen.findByText("2 new since you last wrote")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: copy.ask.newMark })).toHaveLength(2);
  });

  it("says nothing is new when the owner wrote last", async () => {
    serveChanges({ ...SAM_CHANGES, after: 0 });
    drawTimeline();
    expect(await screen.findByText(copy.ask.noneNew)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: copy.ask.newMark })).toBeNull();
  });
});

describe("the Timeline with nothing to show", () => {
  it("names the subject when no line names it, and shows no count", async () => {
    serveChanges({ lines: [], since: "", after: 0 });
    drawTimeline();
    expect(await screen.findByText(copy.ask.empty("Sam Okafor"))).toBeInTheDocument();
    expect(screen.queryByText(copy.ask.noneNew)).toBeNull();
  });

  it("says it is loading until the lines come", () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => new Promise(() => {})),
    );
    drawTimeline();
    expect(screen.getByRole("status")).toHaveTextContent("Loading the timeline");
  });

  it("says the timeline needs the home server when offline", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("offline"))),
    );
    drawTimeline();
    expect(await screen.findByText(copy.ask.timelineOffline)).toBeInTheDocument();
  });

  it("reads the lines again on Try again after a failure", async () => {
    const answers = [reply(500, { error: "Broken" }), reply(200, SAM_CHANGES)];
    serve({ "GET /api/changes": () => answers.shift()! });
    drawTimeline();
    const again = await screen.findByRole("button", { name: copy.states.tryAgain });
    expect(screen.getByText(copy.ask.timelineFailed)).toBeInTheDocument();
    await userEvent.click(again);
    expect(await screen.findByText("Wants a small party.")).toBeInTheDocument();
  });
});
