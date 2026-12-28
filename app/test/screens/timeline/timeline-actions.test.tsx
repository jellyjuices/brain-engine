import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { settleSync, tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { reply } from "../../shell/shell-setup.tsx";
import {
  drawTimeline,
  FILE_LINE,
  HELPER_LINE,
  OWN_LINE,
  rowOf,
  SAM,
  SAM_NOTE,
  sent,
  serveChanges,
} from "./timeline-setup.tsx";

const NOTE_URL = `/api/notes/${SAM}`;

function saved() {
  return reply(200, { undo_id: "u1" });
}

function writes(noteStatus = 200) {
  return {
    "POST /api/note-entry": saved,
    "POST /api/delete-line": saved,
    "POST /api/undo": saved,
    [`GET ${NOTE_URL}`]: () => reply(noteStatus, { ...SAM_NOTE, hash: "h-fresh" }),
    [`PUT ${NOTE_URL}`]: () => reply(200, { ...SAM_NOTE, undo_id: "u1" }),
  };
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-09T09:00:00"));
  resetSyncState();
  registerWrites();
  await clearStore();
  await putNotes([SAM_NOTE]);
});

afterEach(async () => {
  await settleSync();
  cleanup();
  clearToasts();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function draw() {
  drawTimeline();
  render(<AddPanel />);
  return userEvent.setup({ delay: null });
}

async function openOptions(user: ReturnType<typeof userEvent.setup>, title: string) {
  await screen.findByText(title);
  await user.click(await within(rowOf(title)).findByRole("button"));
}

async function bodyNow() {
  return (await getNote(SAM))?.body;
}

describe("adding from the Timeline", () => {
  it("the plus sends a note for today to the subject and names both places", async () => {
    serveChanges(undefined, writes());
    const user = draw();
    await user.click(await screen.findByRole("button", { name: copy.ask.addTo("Sam Okafor") }));
    typeInto(await screen.findByRole("textbox", { name: copy.common.note }), "Eats fish again.");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    expect(await screen.findByText("Added to Today and Sam Okafor")).toBeInTheDocument();
    expect(sent("POST", "/api/note-entry")).toEqual([
      expect.objectContaining({ path: SAM, text: "Eats fish again.", date: "2026-12-09" }),
    ]);
    expect(screen.getByRole("button", { name: /^Undo/ })).toBeInTheDocument();
  });
});

describe("the sheet of a Timeline row", () => {
  it("has Edit and Delete only", async () => {
    serveChanges(undefined, writes());
    const user = draw();
    await openOptions(user, "Wants a small party.");
    const sheet = within(await screen.findByRole("dialog"));
    const rows = within(sheet.getByRole("list")).getAllByRole("button");
    expect(rows.map((row) => row.textContent)).toEqual([copy.common.edit, copy.notes.delete]);
    await user.keyboard("{Escape}");
  });

  it("does not open for a line that is not on this device", async () => {
    serveChanges(undefined, writes());
    draw();
    await screen.findByText("Done: Buy Sam a gift");
    await within(rowOf("Wants a small party.")).findByRole("button");
    expect(within(rowOf("Done: Buy Sam a gift")).queryByRole("button")).toBeNull();
  });
});

describe("Edit on a Timeline row", () => {
  async function editTo(title: string, words: string) {
    const user = draw();
    await openOptions(user, title);
    await tapWhenReady(user, copy.common.edit);
    const box = await screen.findByRole("textbox", { name: copy.common.note });
    const shown = box.textContent;
    typeInto(box, words);
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    return shown;
  }

  it("shows the words of the line and saves only that line, at the hash just read", async () => {
    serveChanges(undefined, writes());
    const shown = await editTo("Sam is now vegetarian.", "Sam is vegan.");
    expect(shown).toBe("Sam is now vegetarian.");
    expect(await screen.findByText(copy.toast.changeToast.edit)).toBeInTheDocument();
    expect(sent("PUT", NOTE_URL)).toEqual([
      expect.objectContaining({
        base: "h-fresh",
        body: SAM_NOTE.body.replace("Sam is now vegetarian.", "Sam is vegan."),
      }),
    ]);
  });

  it("says so and sends nothing when the line is gone from the note", async () => {
    serveChanges(undefined, {
      ...writes(),
      [`GET ${NOTE_URL}`]: () => reply(200, { ...SAM_NOTE, body: "# Notes\n" }),
    });
    await editTo("Wants a small party.", "Wants no party.");
    expect(await screen.findByText(copy.line.noRoom)).toBeInTheDocument();
    expect(sent("PUT", NOTE_URL)).toEqual([]);
  });
});

describe("Delete on a Timeline row", () => {
  async function deleteRow(title: string) {
    const user = draw();
    await openOptions(user, title);
    await tapWhenReady(user, copy.notes.delete);
    return user;
  }

  it.each([
    ["the owner", "Wants a small party.", OWN_LINE],
    ["the helper", "Sam is now vegetarian.", HELPER_LINE],
    ["a file", "New address", FILE_LINE],
  ])("sends the whole line from %s and says Deleted", async (_who, title, line) => {
    serveChanges(undefined, writes());
    await deleteRow(title);
    expect(await screen.findByText(copy.toast.changeToast.drop)).toBeInTheDocument();
    expect(sent("POST", "/api/delete-line")).toEqual([{ path: SAM, line }]);
    expect(await bodyNow()).not.toContain(line);
  });

  it("Undo puts the line back", async () => {
    serveChanges(undefined, writes());
    const user = await deleteRow("Wants a small party.");
    const undo = await screen.findByRole("button", { name: /^Undo/ });
    await waitFor(() => user.click(undo));
    await waitFor(() => expect(sent("POST", "/api/undo")).toEqual([{ id: "u1" }]));
    await waitFor(async () => expect(await bodyNow()).toBe(SAM_NOTE.body));
  });

  it("waits in the queue when the connection is gone", async () => {
    serveChanges(undefined, {
      "POST /api/delete-line": () => {
        throw new TypeError("offline");
      },
    });
    await deleteRow("Wants a small party.");
    await waitFor(async () =>
      expect((await list()).map((item) => item.payload)).toEqual([{ path: SAM, line: OWN_LINE }]),
    );
  });
});
