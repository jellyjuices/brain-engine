import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { resetChanges } from "@/lib/sync/changes.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { doneHistoryLine, parseTodoLine } from "@shared/line/index.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";
import { NOW, note, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const PATH = "projects/garden-shed.md";
const SHED = note(
  PATH,
  "# To-dos\n\n- [x] Order cedar boards · done 2026-11-03\n- [ ] Call the roofer · due 2026-11-20\n- [x] Old plan · done 2026-11-01 · dropped\n",
  { title: "Garden shed", type: "Project" },
);

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  resetChanges();
  await clearStore();
  await putNotes([SHED]);
});

afterEach(async () => {
  await userEvent.keyboard("{Escape}");
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  cleanup();
  clearToasts();
  vi.useRealTimers();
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

describe("tags on a note page", () => {
  it("shows each tag as a chip, and a chip opens Find with the tag typed", async () => {
    const body = "Cedar lasts longer than pine. #wood\n";
    await putNotes([note(PATH, body, { title: "Garden shed", type: "Project", tags: ["garden"] })]);
    const user = draw();
    expect(await screen.findByRole("button", { name: "#garden" })).toBeVisible();
    await user.click(screen.getByRole("button", { name: "#wood" }));
    await waitFor(() => expect(location.pathname).toBe("/find"));
    expect(new URLSearchParams(location.search).get("q")).toBe("#wood");
  });
});

describe("to-dos on a note page", () => {
  it("shows done and open to-dos in one list, and leaves out deleted ones", async () => {
    draw();
    expect(await screen.findByRole("checkbox", { name: "Order cedar boards" })).toBeChecked();
    expect(screen.getAllByRole("checkbox", { name: "Call the roofer" })[0]).not.toBeChecked();
    expect(screen.queryByText("Old plan")).toBeNull();
  });

  it("Mark not done puts it back as open, with Undo", async () => {
    const user = draw();
    await user.click(await screen.findByRole("button", { name: "Order cedar boards" }));
    const names = [copy.todo.notDone, copy.common.edit, copy.common.delete];
    expect(names.map((name) => screen.getByRole("button", { name }).textContent)).toEqual(names);
    await user.click(screen.getByRole("button", { name: copy.todo.notDone }));
    await waitFor(async () => expect(await bodyNow()).toContain("- [ ] Order cedar boards\n"));
    expect(await screen.findByRole("button", { name: /^Undo: /u })).toBeVisible();
  });

  it("Edit changes the words and keeps the due date", async () => {
    const user = draw();
    const [row] = await screen.findAllByRole("button", { name: "Call the roofer" });
    await user.click(row!);
    await user.click(screen.getByRole("button", { name: copy.common.edit }));
    const save = await screen.findByRole("button", { name: copy.common.save });
    const field = screen.getByRole("textbox", { name: copy.notes.editTitle });
    typeInto(field, "Call the roofer about tiles");
    await user.click(save);
    await waitFor(async () =>
      expect(await bodyNow()).toContain("- [ ] Call the roofer about tiles · due 2026-11-20\n"),
    );
    expect(await screen.findByRole("button", { name: /^Undo: /u })).toBeVisible();
  });

  it("a repeat history line draws its re, with and toward as links", async () => {
    const repeat = parseTodoLine(
      "- [ ] Oil the hinges · with [Alex](../people/alex-sample.md) · re [Sleep](../topics/sleep.md) · toward [Sample goal](../goals/sample-goal.md) · every week",
    )!;
    const history = doneHistoryLine(repeat, "2026-11-04");
    await putNotes([
      note(PATH, `# To-dos\n\n${history}\n`, { title: "Garden shed", type: "Project" }),
    ]);
    draw();
    const line = within((await screen.findAllByRole("listitem")).at(-1)!);
    expect(line.getAllByRole("link").map((link) => link.getAttribute("href"))).toEqual([
      noteHref("people/alex-sample.md"),
      noteHref("topics/sleep.md"),
      noteHref("goals/sample-goal.md"),
    ]);
    expect(line.getByRole("link", { name: "Sleep" })).toBeInTheDocument();
    expect(line.getByRole("link", { name: "Sample goal" })).toBeInTheDocument();
    expect(line.getByRole("link", { name: /Alex/u })).toBeInTheDocument();
    expect(screen.queryByText(/\]\(/u)).toBeNull();
  });
});
