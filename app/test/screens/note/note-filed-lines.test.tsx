import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { noteHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const PATH = "topics/sleep.md";
const FACT = "- 2026-11-02 · Slept badly";
const FEELING = "- 2026-11-03 · feeling · Rested at last";
const ROW = { selector: "span" };
const BODY = `# To-dos\n\n- [ ] Buy blinds\n\n# Notes\n\n${FACT}\n${FEELING}\n`;
const SLEEP = note(PATH, BODY, { title: "Sleep", type: "Topic" });

beforeAll(unlockTestVault);

function serve(online: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      online && (url === "/api/delete-line" || url === "/api/undo")
        ? Promise.resolve(new Response(JSON.stringify({ undo_id: "u1" })))
        : Promise.reject(new TypeError(`offline ${url}`)),
    ),
  );
}

function posted(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

beforeEach(async () => {
  resetChanges();
  resetSyncState();
  registerWrites();
  await clearStore();
  await putNotes([SLEEP]);
});

afterEach(async () => {
  await userEvent.keyboard("{Escape}");
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

function draw() {
  render(
    <>
      <NoteRead path={PATH} />
      <Toasts />
    </>,
  );
  return userEvent.setup({ delay: null });
}

function deleteButton(title: string) {
  const row = screen.getByText(title, ROW).closest("li")!;
  return within(row).getByRole("button", { name: copy.todo.archive });
}

async function tapUndo(user: ReturnType<typeof userEvent.setup>) {
  const undo = await screen.findByRole("button", { name: /^Undo/u });
  await waitFor(() => user.click(undo));
}

async function bodyNow() {
  return (await getNote(PATH))?.body;
}

describe("filed fact and feeling lines on a note page", () => {
  it("each one is a row with Delete, and the to-do keeps its own row", async () => {
    serve(true);
    draw();
    expect(await screen.findByText("Slept badly", ROW)).toBeVisible();
    expect(screen.getByText("Rested at last", ROW)).toBeVisible();
    expect([deleteButton("Slept badly"), deleteButton("Rested at last")]).toHaveLength(2);
    expect(screen.getAllByRole("checkbox", { name: "Buy blinds" })[0]).toBeInTheDocument();
  });

  it("Delete removes the line at once, sends it, and shows Deleted with Undo", async () => {
    serve(true);
    const user = draw();
    await screen.findByText("Slept badly", ROW);
    await user.click(deleteButton("Slept badly"));
    await waitFor(async () => expect(await bodyNow()).not.toContain(FACT));
    expect(await bodyNow()).toContain(FEELING);
    await waitFor(() => expect(posted("/api/delete-line")).toEqual([{ path: PATH, line: FACT }]));
    expect(await screen.findByText("Deleted: Slept badly")).toBeVisible();
    expect(screen.getByRole("button", { name: /^Undo/u })).toBeVisible();
    expect(screen.queryByText("Slept badly", ROW)).toBeNull();
  });

  it("Undo asks the home server to undo it and puts the line back", async () => {
    serve(true);
    const user = draw();
    await screen.findByText("Slept badly", ROW);
    await user.click(deleteButton("Slept badly"));
    await tapUndo(user);
    await waitFor(() => expect(posted("/api/undo")).toEqual([{ id: "u1" }]));
    await waitFor(async () => expect(await bodyNow()).toBe(BODY));
    expect(await screen.findByText("Slept badly", ROW)).toBeVisible();
  });

  it("offline, the delete waits in the queue and Undo takes it out", async () => {
    serve(false);
    const user = draw();
    await screen.findByText("Rested at last", ROW);
    await user.click(deleteButton("Rested at last"));
    await waitFor(async () => expect(await bodyNow()).not.toContain(FEELING));
    await waitFor(async () =>
      expect((await list()).map((i) => [i.kind, i.payload])).toEqual([
        ["delete-line", { path: PATH, line: FEELING }],
      ]),
    );
    await tapUndo(user);
    await waitFor(async () => expect(await list()).toEqual([]));
    await waitFor(async () => expect(await bodyNow()).toBe(BODY));
  });
});

describe("links in a filed line", () => {
  it("a fact keeps its re and with links in the row", async () => {
    const line =
      "- 2026-11-02 · Slept badly · re [Sleep](../topics/sleep.md) · with [Alex](../people/alex-sample.md)";
    await putNotes([
      note("projects/garden-shed.md", `# Notes\n\n${line}\n`, {
        title: "Garden shed",
        type: "Project",
      }),
    ]);
    serve(true);
    render(<NoteRead path="projects/garden-shed.md" />);
    const row = within((await screen.findByText(/^Slept badly/u, ROW)).closest("li")!);
    expect(row.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      noteHref("topics/sleep.md"),
      noteHref("people/alex-sample.md"),
    ]);
    expect(screen.queryByText(/\]\(/u)).toBeNull();
  });
});
