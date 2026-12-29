import { beforeEach, describe, expect, it, vi } from "vitest";
import { deleteCapture, sortedInto, sortedIntoPick } from "@/lib/flows/inbox/inbox-flow.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { rememberLanded } from "@/lib/sync/landed-paths.ts";
import { rememberUndoId } from "@/lib/sync/undo-ids.ts";
import { note } from "../../../helpers.ts";

const queueSort = vi.hoisted(() => vi.fn());
const queueSortNew = vi.hoisted(() => vi.fn());
const queueInboxDrop = vi.hoisted(() => vi.fn());

vi.mock("@/lib/sync/writes.ts", () => ({ queueSort, queueInboxDrop }));
vi.mock("@/lib/sync/sort-writes.ts", () => ({ queueSortNew }));
vi.mock("@/lib/sync/outbox.ts", () => ({
  flush: vi.fn(() => Promise.resolve({ sent: ["s1"], dropped: [], left: 0 })),
  has: vi.fn(() => Promise.resolve(false)),
}));
vi.mock("@/lib/sync/sync.ts", () => ({
  syncNow: vi.fn(() => Promise.resolve()),
  syncState: () => ({ offline: false }),
}));
vi.mock("@/components/toast/toast-store.ts", () => ({ toast: vi.fn() }));

const capture = note("inbox/2026-11-05-ask-chantal.md", "Ask Chantal about the cottage dates");
const chantal = note("people/chantal.md", "", { title: "Chantal", type: "Person" });

beforeEach(() => {
  vi.clearAllMocks();
  queueSortNew.mockResolvedValue({ id: "s1", kind: "sort", payload: {}, created_at: "now" });
  queueSort.mockResolvedValue({ id: "s1", kind: "sort", payload: {}, created_at: "now" });
  queueInboxDrop.mockResolvedValue({ id: "s1", kind: "drop", payload: {}, created_at: "now" });
});

describe("sorting one capture", () => {
  it("sorting into a picked person sends a When the home server accepts", async () => {
    await sortedIntoPick(capture, [chantal], { note: chantal });

    expect(queueSort).toHaveBeenCalledWith(capture.path, chantal.path, "someday");
  });

  it("a new subject is made and sorted into by one queued write, and the toast names it with Undo", async () => {
    rememberUndoId("s1", { undo_id: "7a3c9e01" });

    await sortedIntoPick(capture, [chantal], { type: "Person", name: "Sam Lee" });

    expect(queueSortNew).toHaveBeenCalledWith(capture.path, "Person", "Sam Lee", "someday");
    expect(queueSort).not.toHaveBeenCalled();
    expect(toast).toHaveBeenCalledWith(
      "Added to Sam Lee",
      expect.objectContaining({ actions: [expect.objectContaining({ label: "Undo" })] }),
    );
  });

  it("a new subject's toast links to the note the home server made, with Get details", async () => {
    rememberLanded("s1", { into: "people/sam-lee.md" });

    await sortedIntoPick(capture, [chantal], { type: "Person", name: "Sam Lee" });

    expect(toast).toHaveBeenCalledWith(
      "Added to Sam Lee",
      expect.objectContaining({
        href: "/note/people/sam-lee.md",
        actions: expect.arrayContaining([expect.objectContaining({ label: "Get details" })]),
      }),
    );
  });

  it("a new subject's toast has no link before the home server answers", async () => {
    queueSortNew.mockResolvedValueOnce({ id: "s9", kind: "sort", payload: {}, created_at: "now" });

    await sortedIntoPick(capture, [chantal], { type: "Person", name: "Sam Lee" });

    expect(toast).toHaveBeenCalledWith("Added to Sam Lee", {});
  });

  it("two sorts into the same new subject in a row each link to the path of their own answer", async () => {
    queueSortNew
      .mockResolvedValueOnce({ id: "s1", kind: "sort", payload: {}, created_at: "now" })
      .mockResolvedValueOnce({ id: "s2", kind: "sort", payload: {}, created_at: "now" });
    rememberLanded("s1", { into: "people/sam-lee.md" });
    rememberLanded("s2", { into: "people/sam-lee.md" });

    await sortedIntoPick(capture, [chantal], { type: "Person", name: "Sam Lee" });
    await sortedIntoPick(capture, [chantal], { type: "Person", name: "Sam Lee" });

    expect(toast).toHaveBeenCalledTimes(2);
    expect(toast).toHaveBeenNthCalledWith(
      1,
      "Added to Sam Lee",
      expect.objectContaining({ href: "/note/people/sam-lee.md" }),
    );
    expect(toast).toHaveBeenNthCalledWith(
      2,
      "Added to Sam Lee",
      expect.objectContaining({ href: "/note/people/sam-lee.md" }),
    );
  });

  it("a refused sort into a new subject shows the error toast and no link", async () => {
    const { flush } = await import("@/lib/sync/outbox.ts");
    vi.mocked(flush).mockResolvedValueOnce({ sent: [], dropped: ["s1"], left: 0 });
    rememberLanded("s1", { into: "people/sam-lee.md" });

    await sortedIntoPick(capture, [chantal], { type: "Person", name: "Sam Lee" });

    expect(toast).toHaveBeenCalledTimes(1);
    expect(toast).toHaveBeenCalledWith(expect.any(String), { tone: "error" });
  });

  it.each([["chantal"], ["Chantál"]])(
    "a new name %s that matches a subject of the same kind sorts into it and makes no copy",
    async (typed) => {
      await sortedIntoPick(capture, [chantal], { type: "Person", name: typed });

      expect(queueSort).toHaveBeenCalledWith(capture.path, chantal.path, "someday");
      expect(queueSortNew).not.toHaveBeenCalled();
    },
  );

  it("a new name that matches only another kind still makes a new subject", async () => {
    await sortedIntoPick(capture, [chantal], { type: "Place", name: "Chantal" });

    expect(queueSortNew).toHaveBeenCalledWith(capture.path, "Place", "Chantal", "someday");
  });

  it("taking the suggested home sends that home with a When and says where it went", async () => {
    await sortedInto(capture, chantal);

    expect(queueSort).toHaveBeenCalledWith(capture.path, chantal.path, "someday");
    expect(toast).toHaveBeenCalledWith("Added to Chantal", expect.anything());
  });

  it("deleting drops the capture and sorts nothing", async () => {
    await deleteCapture(capture);

    expect(queueInboxDrop).toHaveBeenCalledWith(capture.path);
    expect(queueSort).not.toHaveBeenCalled();
  });
});
