import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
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

describe("the way to the Timeline", () => {
  it("a subject page has a View timeline row to its own Timeline", async () => {
    await putNotes(PAGES);
    render(<NoteRead path="people/alex-sample.md" />);
    expect(await screen.findByRole("link", { name: /View timeline/ })).toHaveAttribute(
      "href",
      "/timeline/people/alex-sample.md",
    );
  });

  it("a journal page has no View timeline row", async () => {
    await putNotes([
      note("journal/2026-12-10.md", "We walked to the lake.\n", { type: "Journal" }),
    ]);
    render(<NoteRead path="journal/2026-12-10.md" />);
    await screen.findByText("We walked to the lake.");
    expect(screen.queryByRole("link", { name: /View timeline/ })).toBeNull();
  });
});

describe("a spoken journal entry", () => {
  const SPOKEN = note("journal/2026-12-10-1942-walk-with-mika.md", "We walked to the lake.\n", {
    type: "Journal",
    title: "Walk with Mika",
    meta: { audio: "journal/audio/2026-12-10-1942-walk-with-mika.webm" },
  });
  const RECORDING_URL = `/api/journal/audio?path=${encodeURIComponent(SPOKEN.path)}`;

  function serveRecording(status: number, body: unknown) {
    const fetched = vi.fn(async (url: string) =>
      url === RECORDING_URL ? reply(status, body) : reply(404, { error: "No" }),
    );
    vi.stubGlobal("fetch", fetched);
    return fetched;
  }

  beforeEach(async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:walk");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    await putNotes([SPOKEN]);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it("shows the player, then What you said, then the text", async () => {
    serveRecording(200, { type: "audio/webm", audio: btoa("webm opus bytes") });
    render(<NoteRead path={SPOKEN.path} />);
    const parts = {
      text: await screen.findByText("We walked to the lake."),
      header: await screen.findByRole("heading", { name: copy.voice.transcript }),
      player: await screen.findByRole("button", { name: copy.voice.play }),
    };
    expect(onScreenOrder(parts)).toEqual(["player", "header", "text"]);
  });

  it("shows only the text when the home server has no recording", async () => {
    const fetched = serveRecording(404, { error: "This entry has no recording." });
    render(<NoteRead path={SPOKEN.path} />);
    await screen.findByText("We walked to the lake.");
    await vi.waitFor(() => expect(fetched.mock.calls.flat()).toContain(RECORDING_URL));
    await act(async () => {});
    expect(screen.queryByRole("button", { name: copy.voice.play })).toBeNull();
    expect(screen.queryByRole("heading", { name: copy.voice.transcript })).toBeNull();
  });
});
