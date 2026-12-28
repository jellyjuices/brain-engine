import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { takeAddRequest } from "@/components/add-panel/add-request.ts";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { openTimelineLine } from "@/lib/flows/notes/timeline-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import type { ChangeLine } from "@/lib/sync/changes-api.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { note, unlockTestVault } from "../../../helpers.ts";

const sheet = vi.hoisted(() => vi.fn());
vi.mock("@/components/timeline-sheet/timeline-sheet.tsx", () => ({ timelineSheet: sheet }));

const SUBJECT = "people/sam-okafor.md";
const PARTY = "- 2026-11-28 · Sam's party is on Saturday";
const BODY = `# Notes\n\n- 2026-11-30 · Met Sam\n${PARTY}\n- 2026-11-28 · Sam's party is on Saturday\n`;
const SAM = note(SUBJECT, BODY, { type: "Person", title: "Sam Okafor" });
const LINE: ChangeLine = {
  date: "2026-11-28",
  text: "Sam's party is on Saturday",
  path: SUBJECT,
  origin: "you",
};

function calls(path: string) {
  const all = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [string, RequestInit][];
  return all.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

async function edit() {
  sheet.mockResolvedValueOnce("edit");
  await openTimelineLine(LINE, SUBJECT);
  return takeAddRequest();
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  await clearStore();
  clearToasts();
  resetSyncState();
  registerWrites();
  sheet.mockReset();
  takeAddRequest();
  vi.stubGlobal(
    "fetch",
    vi.fn(async () => new Response(JSON.stringify({ undo_id: "u1" }))),
  );
  await putNotes([SAM]);
});

describe("a tap on a timeline line", () => {
  it("edit opens the add sheet with the line text and the subject", async () => {
    const request = await edit();
    expect(request).toMatchObject({ about: SUBJECT, text: LINE.text });
  });

  it("save replaces only the first matching line and toasts Edited", async () => {
    const request = await edit();
    await request?.save?.("Sam's party is on\nSunday");
    const stored = await getNote(SUBJECT);
    expect(stored?.body).toBe(
      `# Notes\n\n- 2026-11-30 · Met Sam\n- 2026-11-28 · Sam's party is on Sunday\n- 2026-11-28 · Sam's party is on Saturday\n`,
    );
    expect(toastSnapshot()[0]?.message).toBe("Edited");
  });

  it("an empty box returns false and writes nothing", async () => {
    const request = await edit();
    expect(await request?.save?.("  ")).toBe(false);
    expect((await getNote(SUBJECT))?.body).toBe(BODY);
    expect(calls(`/api/notes/${SUBJECT}`)).toEqual([]);
  });

  it("delete removes the first matching line, queues it and toasts Deleted", async () => {
    sheet.mockResolvedValueOnce("delete");
    await openTimelineLine(LINE, SUBJECT);
    expect((await getNote(SUBJECT))?.body).toBe(
      `# Notes\n\n- 2026-11-30 · Met Sam\n- 2026-11-28 · Sam's party is on Saturday\n`,
    );
    expect(calls("/api/delete-line")).toEqual([{ path: SUBJECT, line: PARTY }]);
    const toast = toastSnapshot()[0];
    expect(toast?.message).toBe("Deleted");
    expect(toast?.actions?.some((a) => a.label === "Undo")).toBe(true);
  });

  it("a closed sheet writes nothing", async () => {
    sheet.mockResolvedValueOnce(null);
    await openTimelineLine(LINE, SUBJECT);
    expect((await getNote(SUBJECT))?.body).toBe(BODY);
    expect(takeAddRequest()).toBeNull();
  });

  it("a line with no raw line opens nothing", async () => {
    await openTimelineLine({ ...LINE, text: "Done: Buy cedar" }, SUBJECT);
    expect(sheet).not.toHaveBeenCalled();
  });

  it("works on the note of the line when it is not the subject", async () => {
    const other = note("topics/party.md", `# Notes\n\n${PARTY}\n`, { title: "Party" });
    await putNotes([other]);
    sheet.mockResolvedValueOnce("delete");
    await openTimelineLine({ ...LINE, path: other.path }, SUBJECT);
    expect(calls("/api/delete-line")).toEqual([{ path: other.path, line: PARTY }]);
  });
});
