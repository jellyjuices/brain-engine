import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { go } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { NoteScreen } from "@/screens/note/note.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const PATH = "projects/garden-shed.md";

const GOAL = note(
  "goals/sample-goal.md",
  "# Targets\n\n- [ ] Hike 10 km\n\n# People\n\n- [Alex Sample](../people/alex-sample.md) · coach\n",
  { type: "Goal", title: "Sample goal", meta: { areas: ["health", "fitness"] } },
);
const CHIP = { path: GOAL.path, title: "Sample goal", areas: ["health", "fitness"] };
const ALEX = note("people/alex-sample.md", "# Notes\n\nMet at the trail.\n", {
  type: "Person",
  title: "Alex Sample",
});
const SHOES = note(
  "decisions/pick-shoes.md",
  "# Options\n\nTwo pairs.\n\n# Goals\n\n- [Sample goal](../goals/sample-goal.md)\n",
  { type: "Decision", title: "Pick shoes?" },
);

function serve(noteStatus: number) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      Promise.resolve(
        url.startsWith("/api/notes?")
          ? reply(200, { now: "2026-11-05T09:00:00.000Z", notes: [] })
          : reply(noteStatus, { error: "No note" }),
      ),
    ),
  );
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("Note states", () => {
  it("a note the home server does not have says it is missing", async () => {
    serve(404);
    render(<NoteRead path={PATH} />);
    expect(await screen.findByText(copy.notes.missingTitle)).toBeInTheDocument();
    expect(screen.queryByText(copy.states.offlineTitle)).toBeNull();
  });

  it("no connection says offline, not missing", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
    render(<NoteRead path={PATH} />);
    expect(await screen.findByText(copy.states.offlineTitle)).toBeInTheDocument();
    expect(screen.queryByText(copy.notes.missingTitle)).toBeNull();
  });

  it("a server error offers Try again", async () => {
    serve(500);
    render(<NoteRead path={PATH} />);
    expect(await screen.findByRole("button", { name: copy.states.tryAgain })).toBeInTheDocument();
  });
});

describe("a note and its goals", () => {
  beforeEach(async () => {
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
    await putNotes([GOAL, ALEX, SHOES]);
  });

  it("/note/<goal path> replaces itself with the goal page, adding no history step", async () => {
    go("/goals");
    go("/note/goals/sample-goal.md");
    await waitFor(() => expect(location.pathname).toBe("/note/goals/sample-goal.md"));
    const steps = history.length;
    render(<NoteScreen />);
    await waitFor(() =>
      expect([location.pathname, history.length]).toEqual(["/goal/goals/sample-goal.md", steps]),
    );
  });

  it.each([
    ["a person the goal lists", ALEX.path],
    ["a decision that lists the goal", SHOES.path],
  ])("%s shows the goal once, as a chip", async (_, path) => {
    render(<NoteRead path={path} />);
    await screen.findByRole("button", { name: "Sample goal" });
    expect(screen.getAllByText("Sample goal")).toHaveLength(1);
  });

  it("tapping the goal chip opens the goal page", async () => {
    const user = userEvent.setup({ delay: null });
    go(`/note/${ALEX.path}`);
    render(<NoteRead path={ALEX.path} />);
    await user.click(await screen.findByRole("button", { name: "Sample goal" }));
    await waitFor(() => expect(location.pathname).toBe("/goal/goals/sample-goal.md"));
  });
});
