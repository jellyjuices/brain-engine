import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { BrainScreen } from "@/screens/brain/brain.tsx";
import { note, unlockTestVault } from "../../helpers.ts";

function decision(slug: string, status: string, meta: Record<string, string> = {}) {
  return note(`decisions/${slug}.md`, "", {
    title: slug,
    type: "Decision",
    status,
    meta: { areas: ["home"], ...meta },
  });
}

const NOTES = [
  note("areas/home.md", "", { title: "Home", type: "Area" }),
  decision("Move the sink?", "open", { decide_by: "2027-01-05" }),
  decision("Take the contract?", "open"),
  decision("Keep the van?", "decided", { decided: "2026-11-28" }),
  decision("Sell the bike?", "decided"),
];

function open(path: string) {
  history.replaceState(null, "", path);
  startRouter();
  render(<BrainScreen />);
}

function rows() {
  return screen.getAllByRole("link").map((row) => row.textContent);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  await putNotes(NOTES);
});

afterEach(() => {
  cleanup();
  stopRouter();
});

describe("Brain tab lists", () => {
  it("follows the order of the mock and counts the open decisions", async () => {
    open("/brain");
    await screen.findByRole("link", { name: /Decisions/u });

    const titles = rows().map((text) => text?.replace(/\d.*$/u, ""));

    const folders = copy.notes.folders;
    expect(titles.slice(0, 7)).toEqual([
      folders.areas,
      folders.projects,
      folders.people,
      folders.events,
      folders.decisions,
      copy.notes.wins.title,
      folders.groups,
    ]);
    expect(screen.getByText(copy.notes.openDecisions(2))).toBeInTheDocument();
  });

  it("lists open decisions by their date, then the decided ones, with and without a day", async () => {
    open("/brain/decisions");
    await screen.findByRole("link", { name: /Move the sink/u });

    expect(rows()).toEqual([
      "Move the sink?Home · Decide by January 5, 2027",
      "Take the contract?Home · No date",
      "Keep the van?Home · Decided November 28, 2026",
      "Sell the bike?Home",
    ]);
  });

  it("says there are no notes with no decision", async () => {
    await clearStore();
    await putNotes([NOTES[0]!]);
    open("/brain/decisions");

    expect(await screen.findByText(copy.notes.emptyFolder)).toBeInTheDocument();
    expect(screen.queryByText(copy.notes.decided)).toBeNull();
  });
});
