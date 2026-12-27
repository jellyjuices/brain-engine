import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import type { AnswerNote } from "@/lib/sync/answers-api.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { SCREENS } from "@/shell/screens.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";

const VALUES = note("me/values.md", "# Intake log\n", { type: "Lens", title: "Values" });

const NOTES: AnswerNote[] = [
  {
    path: "me/people.md",
    title: "People",
    answers: [
      { newest: { id: "a1", date: "2026-12-02", text: "Theo is the first I call" }, older: [] },
    ],
  },
  {
    path: VALUES.path,
    title: "Values",
    answers: [
      {
        newest: { id: "b3", date: "2026-12-06", text: "A slow week suits me" },
        older: [
          { id: "b2", date: "2026-03-20", text: "Slow still wins" },
          { id: "b1", date: "2025-10-02", text: "I only feel useful when busy" },
        ],
      },
      {
        newest: { id: "c1", date: "2026-11-18", text: "Teaching shows me what I know" },
        older: [],
      },
    ],
  },
];

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

function serve(answers: () => Response) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url === "/api/intake/answers"
        ? answers()
        : reply(200, { now: "2026-12-07T09:00:00.000Z", notes: [] }),
    ),
  );
}

function open(path: string) {
  history.replaceState(null, "", path);
  startRouter();
  render(<Host />);
  return userEvent.setup();
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  stopRouter();
  vi.unstubAllGlobals();
  history.replaceState(null, "", "/");
});

describe("Timeline in Me", () => {
  it("shows answers from all notes newest first, each older answer under its newer one", async () => {
    serve(() => reply(200, { notes: NOTES }));

    open("/timeline/me");

    expect(await screen.findByRole("heading", { name: /December 2026/ })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: /November 2026/ })).toBeInTheDocument();
    const entries = screen.getAllByRole("listitem");
    expect(
      entries.map((entry) =>
        within(entry)
          .getAllByRole("link")
          .map((link) => link.textContent),
      ),
    ).toEqual([
      [
        "A slow week suits meSun Dec 6 · Values",
        "Slow still winsEarlier · Fri Mar 20 2026",
        "I only feel useful when busyEarlier · Thu Oct 2 2025",
      ],
      ["Theo is the first I callWed Dec 2 · People"],
      ["Teaching shows me what I knowWed Nov 18 · Values"],
    ]);
  });

  it("opens from the row in Me, and a tap on an older answer opens its note", async () => {
    serve(() => reply(200, { notes: NOTES }));
    await putNotes([VALUES]);
    const user = open("/brain/me");

    await user.click(await screen.findByRole("link", { name: /^Open timeline/ }));
    await user.click(await screen.findByRole("link", { name: /Slow still wins/ }));

    expect(location.pathname).toBe("/note/me/values.md");
    expect(await screen.findByRole("heading", { name: "Values" })).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Open timeline/ })).toBeNull();
  });

  it("says there are no answers yet, with the drawing", async () => {
    serve(() => reply(200, { notes: [] }));

    open("/timeline/me");

    const words = await screen.findByText(copy.ask.noAnswers);
    expect(words.parentElement?.querySelector("svg")).toBeInTheDocument();
  });
});

describe("Me with no notes", () => {
  it("shows the drawing and no way to the timeline", async () => {
    serve(() => reply(200, { notes: [] }));
    await putNotes([note("people/alex.md", "# Notes\n", { type: "Person", title: "Alex" })]);

    open("/brain/me");

    const words = await screen.findByText(copy.notes.emptyFolder);
    expect(words.parentElement?.querySelector("svg")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /^Open timeline/ })).toBeNull();
  });
});
