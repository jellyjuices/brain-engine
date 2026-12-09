import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const CHIP = { path: "goals/sample-goal.md", title: "Sample goal", areas: ["fitness"] };
const BODY = "# Notes\n\nKeep the receipts.\n";

const PAGES = [
  note("projects/garden-shed.md", BODY, { type: "Project", title: "Garden shed", tags: ["build"] }),
  note("people/alex-sample.md", BODY, { type: "Person", title: "Alex Sample", tags: ["build"] }),
  note("topics/woodwork.md", BODY, { type: "Topic", title: "Woodwork", tags: ["build"] }),
];

function linkingTo(path: string) {
  return note("decisions/pick-paint.md", `# Options\n\nSee [the page](../${path}).\n`, {
    type: "Decision",
    title: "Pick paint?",
  });
}

const ORDER = ["title", "tags", "goals", "notes", "linked from"];

function onScreenOrder(parts: Record<string, Element>) {
  return Object.entries(parts)
    .sort(([, a], [, b]) =>
      a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1,
    )
    .map(([name]) => name);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      Promise.resolve(
        url.startsWith("/api/note-goals?path=")
          ? reply(200, { goals: [CHIP], path: "" })
          : reply(404, { error: "No" }),
      ),
    ),
  );
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("one order of parts on every page", () => {
  it.each(PAGES.map((page) => [page.type, page] as const))(
    "a %s page shows title, tags, goals, notes, then linked from",
    async (_, page) => {
      await putNotes([page, linkingTo(page.path)]);
      render(<NoteRead path={page.path} />);
      const parts = {
        "linked from": await screen.findByText(copy.notes.linkedFrom),
        notes: screen.getByText("Keep the receipts."),
        goals: await screen.findByRole("button", { name: "Sample goal" }),
        tags: screen.getByText("#build"),
        title: screen.getByRole("textbox", { name: copy.notes.editTitle }),
      };
      expect(onScreenOrder(parts)).toEqual(ORDER);
    },
  );
});
