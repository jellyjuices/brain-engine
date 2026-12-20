import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { useRoute } from "@/hooks/use-route.ts";
import type { ChangeLine, Changes } from "@/lib/sync/changes-api.ts";
import { SCREENS } from "@/shell/screens.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const PATH = "people/sam-okafor.md";

const SAM = note(PATH, "# Notes\n", { type: "Person", title: "Sam Okafor" });

type Reply =
  | { ok: true; status: number; data: Changes }
  | { ok: false; offline: boolean; status?: number; error?: string };

const state = vi.hoisted(() => ({ reply: null as unknown, notes: [] as unknown[] }));
const apiMock = vi.hoisted(() => vi.fn(async () => state.reply));

vi.mock("@/lib/sync/api.ts", () => ({ api: apiMock }));
vi.mock("@/hooks/use-notes.ts", () => ({ useNotes: () => state.notes }));

function Host() {
  const { Component } = SCREENS[useRoute().name];
  return <Component />;
}

function serve(data: Changes) {
  const reply: Reply = { ok: true, status: 200, data };
  state.reply = reply;
}

function open() {
  history.replaceState(null, "", `/timeline/${PATH}`);
  render(<Host />);
}

const LINES: ChangeLine[] = [
  { date: "2026-12-10", text: "Helper line", path: "a.md", origin: "helper" },
  { date: "2026-12-05", text: "File line", path: "b.md", origin: "file" },
  { date: "2026-11-20", text: "Owner line", path: "c.md", origin: "you" },
  { date: "2026-11-01", text: "Oldest line", path: "d.md", origin: "you" },
];

beforeAll(unlockTestVault);

beforeEach(() => {
  state.reply = null;
  state.notes = [SAM];
  apiMock.mockClear();
});

afterEach(cleanup);

describe("timeline screen", () => {
  it("shows one busy row while the read is pending", () => {
    state.reply = new Promise(() => {});
    open();
    const row = screen.getByText(copy.ask.timeline, { selector: "span" }).closest("[aria-busy]");
    expect(row).not.toBeNull();
  });

  it("groups lines by month, newest first, with the subject as kicker", async () => {
    serve({ lines: LINES, since: "2026-11-20", after: 2 });
    open();
    const headings = await screen.findAllByRole("heading", { level: 2 });
    expect(headings.map((h) => h.textContent)).toEqual([
      expect.stringContaining("December 2026"),
      expect.stringContaining("November 2026"),
    ]);
    expect(screen.getByText("Sam Okafor")).toBeInTheDocument();
  });

  it("marks each line You, Helper or File", async () => {
    serve({ lines: LINES, since: "2026-11-20", after: 2 });
    open();
    const row = (await screen.findByText("Helper line")).closest("li") as HTMLElement;
    expect(within(row).getByText("Helper")).toBeInTheDocument();
    expect(screen.getAllByText("You")).toHaveLength(2);
    expect(screen.getByText("File")).toBeInTheDocument();
  });

  it("says how many lines are new and marks them", async () => {
    serve({ lines: LINES, since: "2026-11-20", after: 2 });
    open();
    expect(await screen.findByText("2 new since you last wrote")).toBeInTheDocument();
    expect(screen.getAllByRole("img", { name: copy.ask.newMark })).toHaveLength(2);
  });

  it("says nothing is new when after is 0", async () => {
    serve({ lines: LINES.slice(2), since: "2026-11-20", after: 0 });
    open();
    expect(await screen.findByText(copy.ask.noneNew)).toBeInTheDocument();
    expect(screen.queryByRole("img", { name: copy.ask.newMark })).toBeNull();
  });

  it("shows the empty words and no chip when there are no lines", async () => {
    serve({ lines: [], since: "", after: 0 });
    open();
    expect(await screen.findByText("No notes or to-dos name Sam Okafor yet.")).toBeInTheDocument();
    expect(screen.queryByText(copy.ask.noneNew)).toBeNull();
  });

  it("shows the failed words when the read fails", async () => {
    state.reply = { ok: false, offline: false, status: 500, error: "x" } satisfies Reply;
    open();
    expect(await screen.findByText(copy.ask.timelineFailed)).toBeInTheDocument();
  });
});
