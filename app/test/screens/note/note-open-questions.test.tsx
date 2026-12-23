import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, onTestFinished, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const PATH = "topics/sleep.md";
const OPEN1 = "- 2026-12-10 \u00b7 open \u00b7 Should I see a sleep doctor?";
const OPEN2 = "- 2026-11-28 \u00b7 open \u00b7 Is the room too warm?";
const DONE = "- 2026-11-02 \u00b7 Slept badly";
const BODY = `# To-dos\n\n- [ ] Buy blinds\n\n# Notes\n\n${OPEN1}\n${OPEN2}\n${DONE}\n`;
const SLEEP = note(PATH, BODY, { title: "Sleep", type: "Topic" });

beforeAll(unlockTestVault);

function serve(online: boolean) {
  vi.stubGlobal(
    "fetch",
    vi.fn((url: string) =>
      online && (url === "/api/close-question" || url === "/api/delete-line" || url === "/api/undo")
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
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-13T10:00:00"));
  resetChanges();
  resetSyncState();
  registerWrites();
  await clearStore();
  await putNotes([SLEEP]);
});

afterEach(async () => {
  vi.useRealTimers();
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

async function bodyNow() {
  return (await getNote(PATH))?.body;
}

describe("Open questions on a note page", () => {
  it("shows the heading with the count and both questions", async () => {
    serve(true);
    draw();
    expect(await screen.findByText(copy.line.openQuestions)).toBeVisible();
    expect(screen.getByText("2")).toBeVisible();
    expect(await screen.findByText("Should I see a sleep doctor?")).toBeVisible();
    expect(screen.getByText("Is the room too warm?")).toBeVisible();
  });

  it("the open lines do not show in the body", async () => {
    serve(true);
    draw();
    const ROW = { selector: "span" };
    expect(await screen.findByText("Slept badly", ROW)).toBeVisible();
    expect(screen.queryByText(/\u00b7 open \u00b7/)).toBeNull();
  });

  it("Done posts to close-question, removes the question, and shows Marked done", async () => {
    serve(true);
    const user = draw();
    await screen.findByText("Should I see a sleep doctor?");
    await user.click(await screen.findByText("Should I see a sleep doctor?"));
    await user.click(await screen.findByText(copy.line.markDone));
    await waitFor(() =>
      expect(posted("/api/close-question")).toEqual([{ path: PATH, line: OPEN1 }]),
    );
    await waitFor(() => expect(screen.getByText("Marked done")).toBeVisible());
    expect(screen.getByText("1")).toBeVisible();
    const body = await bodyNow();
    expect(body).toContain("done 2026-12-13");
    expect(body).toContain("Should I see a sleep doctor?");
    expect(body).not.toContain(OPEN1);
    expect(body).toContain(OPEN2);
    expect(body).toContain(DONE);
  });

  it("Answer in intake is the first choice and opens intake with that question", async () => {
    serve(false);
    stopRouter();
    startRouter();
    onTestFinished(stopRouter);
    const user = draw();
    await user.click(await screen.findByText("Should I see a sleep doctor?"));
    const dialog = await screen.findByRole("dialog");
    const choices = within(dialog).getAllByRole("listitem");
    expect(choices[0]).toHaveTextContent(copy.line.answerInIntake);
    expect(dialog).toHaveTextContent(copy.line.markDone);
    expect(dialog).toHaveTextContent(copy.line.deleteQuestion);
    await user.click(within(dialog).getByRole("button", { name: copy.line.answerInIntake }));
    await waitFor(() => expect(location.pathname).toBe("/intake"));
    const params = new URLSearchParams(location.search);
    expect([params.get("about"), params.get("line")]).toEqual([PATH, OPEN1]);
    expect(await bodyNow()).toBe(BODY);
  });

  it("Delete posts to delete-line and removes the line", async () => {
    serve(true);
    const user = draw();
    await screen.findByText("Is the room too warm?");
    await user.click(await screen.findByText("Is the room too warm?"));
    const dialog = await screen.findByRole("dialog");
    const deleteBtn = within(dialog).getByRole("button", { name: copy.line.deleteQuestion });
    await user.click(deleteBtn);
    await waitFor(() => expect(posted("/api/delete-line")).toEqual([{ path: PATH, line: OPEN2 }]));
    expect(screen.getByText("1")).toBeVisible();
    expect(await bodyNow()).not.toContain(OPEN2);
  });

  it("a note with no open line shows no Open questions heading", async () => {
    await putNotes([
      note("topics/reading.md", "# Notes\n\n- 2026-10-01 \u00b7 Good book.\n", {
        title: "Reading",
      }),
    ]);
    serve(true);
    render(
      <>
        <NoteRead path="topics/reading.md" />
        <Toasts />
      </>,
    );
    await screen.findByText("Good book.");
    expect(screen.queryByText(copy.line.openQuestions)).toBeNull();
  });
});
