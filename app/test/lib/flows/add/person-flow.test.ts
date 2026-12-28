import "fake-indexeddb/auto";
import { beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { addBirthday, addPartner } from "@/lib/flows/add/person-flow.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { note, unlockTestVault } from "../../../helpers.ts";

const sheets = vi.hoisted(() => ({ birthdaySheet: vi.fn(), pickNote: vi.fn() }));
const queued = { id: "p1", kind: "edit", payload: {}, created_at: "now" };

vi.mock("@/components/person-sheet/person-sheet.tsx", () => ({
  birthdaySheet: sheets.birthdaySheet,
}));
vi.mock("@/components/picker-sheet/picker-sheet.tsx", () => ({ pickNote: sheets.pickNote }));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueBirthday: vi.fn(() => Promise.resolve(queued)),
}));
vi.mock("@/lib/sync/edit-send.ts", () => ({
  queueEdit: vi.fn(() => Promise.resolve(queued)),
}));
vi.mock("@/lib/sync/outbox.ts", () => ({
  flush: vi.fn(() => Promise.resolve({ sent: ["p1"], dropped: [], left: 0 })),
  has: vi.fn(() => Promise.resolve(false)),
}));
vi.mock("@/lib/sync/sync.ts", () => ({
  syncNow: vi.fn(() => Promise.resolve()),
  syncState: () => ({ offline: false }),
}));
vi.mock("@/components/toast/toast-store.ts", () => ({ toast: vi.fn() }));

import { queueEdit } from "@/lib/sync/edit-send.ts";
import { queueBirthday } from "@/lib/sync/writes.ts";

const chantal = note("people/chantal.md", "# People\n", { title: "Chantal", type: "Person" });
const elena = note("people/elena.md", "", { title: "Elena", type: "Person" });

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.clearAllMocks();
  await clearStore();
  await putNotes([chantal, elena]);
});

describe("person writes", () => {
  it("a saved birthday shows on the person and is queued", async () => {
    sheets.birthdaySheet.mockResolvedValue("1984-03-12");

    await addBirthday(chantal);

    expect((await getNote(chantal.path))?.meta.birthday).toBe("1984-03-12");
    expect(queueBirthday).toHaveBeenCalledWith(chantal.path, "1984-03-12");
  });

  it("a saved partner is added under People and queued on the hash that was read", async () => {
    sheets.pickNote.mockResolvedValue(elena);

    await addPartner(chantal);

    const body = (await getNote(chantal.path))?.body;
    expect(body).toContain("- [Elena](../people/elena.md) · partner");
    expect(queueEdit).toHaveBeenCalledWith(chantal.path, body, chantal.hash);
  });
});
