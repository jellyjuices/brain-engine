import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { openInboxItem } from "@/flows/inbox-flow.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../helpers.ts";

const inboxSheet = vi.hoisted(() => vi.fn());
const todoSheet = vi.hoisted(() => vi.fn().mockResolvedValue(null));

vi.mock("@/components/inbox-sheet/inbox-sheet.tsx", () => ({ inboxSheet }));
vi.mock("@/components/todo-sheet/todo-sheet.tsx", () => ({ todoSheet }));

const capture = note("inbox/2026-11-05-ask-chantal.md", "Ask Chantal about the cottage dates");
const messy = note(
  "inbox/2026-11-05-ask-chantal-messy.md",
  "# Ask Chantal\nabout  the cottage dates",
);
const chantal = note("people/chantal.md", "", { title: "Chantal", type: "Person" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  await clearStore();
  await putNotes([chantal]);
  clearToasts();
  todoSheet.mockClear();
  resetSyncState();
  registerWrites();
});

function answering(sort: unknown) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string) => new Response(JSON.stringify(path === "/api/sort" ? sort : {}))),
  );
}
function undoBodies() {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls
    .filter(([path]) => path === "/api/undo")
    .map(([, init]) => JSON.parse(String(init.body)));
}

describe("inbox sheet toasts", () => {
  it("sorting names the subject it went into", async () => {
    answering({ undo_id: "5c1e" });
    inboxSheet.mockResolvedValue({ kind: "sort", into: chantal.path, when: "someday" });

    await openInboxItem(capture);

    expect(toastSnapshot()[0]?.message).toBe("Added to Chantal");
  });

  it("tells the sheet the date and the subject the row already holds", async () => {
    inboxSheet.mockResolvedValue(null);

    await openInboxItem(note("inbox/a.md", "2026-12-20 Ask @Chantal about the dates"), "about");
    await openInboxItem(capture, "about");

    expect(inboxSheet.mock.calls.slice(-2).map((call) => call[2])).toEqual([
      { into: chantal.path, when: "2026-12-20" },
      { into: undefined, when: undefined },
    ]);
  });

  it("Undo on the sort toast asks the home server to undo it", async () => {
    answering({ undo_id: "5c1e" });
    inboxSheet.mockResolvedValue({ kind: "sort", into: chantal.path, when: "someday" });
    await openInboxItem(capture);

    toastSnapshot()[0]
      ?.actions.find((a) => a.label === "Undo")
      ?.onClick();

    await vi.waitFor(async () => {
      await flush();
      expect(undoBodies()).toEqual([{ id: "5c1e" }]);
    });
  });

  it("the sort toast links to the subject, keeps Undo and has a View to-do action", async () => {
    answering({ undo_id: "5c1e" });
    inboxSheet.mockResolvedValue({ kind: "sort", into: chantal.path, when: "someday" });

    await openInboxItem(capture);

    const toast = toastSnapshot()[0];
    expect(toast?.href).toBe(noteHref("people/chantal.md"));
    expect(toast?.actions.map((a) => a.label)).toEqual(["View to-do", "Undo"]);

    toast?.actions.find((a) => a.label === "View to-do")?.onClick();

    await vi.waitFor(() => expect(todoSheet).toHaveBeenCalled());
    expect(todoSheet.mock.calls[0]?.[0]).toEqual({
      text: "Ask Chantal about the cottage dates",
      path: "people/chantal.md",
      subject: "Chantal",
      kind: "todo",
      ref: "people/chantal.md::Ask Chantal about the cottage dates",
    });
  });

  it("the to-do ref carries the date it was sorted to", async () => {
    answering({ undo_id: "5c1e" });
    inboxSheet.mockResolvedValue({ kind: "sort", into: chantal.path, when: "2026-11-12" });

    await openInboxItem(capture);
    toastSnapshot()[0]
      ?.actions.find((a) => a.label === "View to-do")
      ?.onClick();

    await vi.waitFor(() => expect(todoSheet).toHaveBeenCalled());
    expect(todoSheet.mock.calls[0]?.[0]).toMatchObject({ due: "2026-11-12" });
  });

  it("the to-do ref uses the same text the home server files", async () => {
    answering({ undo_id: "5c1e" });
    inboxSheet.mockResolvedValue({ kind: "sort", into: chantal.path, when: "someday" });

    await openInboxItem(messy);
    toastSnapshot()[0]
      ?.actions.find((a) => a.label === "View to-do")
      ?.onClick();

    await vi.waitFor(() => expect(todoSheet).toHaveBeenCalled());
    const text = "# Ask Chantal about  the cottage dates";
    expect(todoSheet.mock.calls[0]?.[0]).toMatchObject({
      text,
      ref: `people/chantal.md::${text}`,
    });
  });
});
