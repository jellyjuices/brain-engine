import "fake-indexeddb/auto";
import { renderHook } from "@testing-library/react";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { useDraft } from "@/hooks/use-draft.ts";
import { DRAFT_MS, readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { list } from "@/lib/sync/outbox.ts";
import { unlockTestVault } from "../helpers.ts";

beforeAll(unlockTestVault);
afterEach(() => vi.useRealTimers());

const EDIT = { body: "Call the vet on Monday", tags: [] };

describe("useDraft", () => {
  it("keeps a draft on the device after the pause, and queues nothing without a remote", async () => {
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    const { result } = renderHook(() => useDraft("notes/pets.md", () => {}));
    result.current.keep(EDIT);
    vi.advanceTimersByTime(DRAFT_MS);
    vi.useRealTimers();
    await vi.waitFor(async () => expect(await readDraft("notes/pets.md")).toEqual(EDIT));
    expect(await list()).toEqual([]);
  });

  it("drops a kept draft", async () => {
    await storeDraft("notes/pets.md", EDIT);
    const { result } = renderHook(() => useDraft("notes/pets.md", () => {}));
    result.current.drop();
    await vi.waitFor(async () => expect(await readDraft("notes/pets.md")).toBeNull());
  });
});
