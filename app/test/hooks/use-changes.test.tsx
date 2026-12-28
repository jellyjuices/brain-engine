import "fake-indexeddb/auto";
import { act, cleanup, renderHook, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { useChanges } from "@/hooks/use-changes.ts";
import type { Changes } from "@/lib/sync/changes-api.ts";
import { putNotes } from "@/lib/storage/store.ts";
import { note, unlockTestVault } from "../helpers.ts";

const SAM = "people/sam-okafor.md";
const LENA = "people/lena-ortiz.md";

function changesOf(path: string, text: string): Changes {
  return {
    lines: [{ date: "2026-11-28", text, path, origin: "you" }],
    since: "2026-11-28",
    after: 0,
  };
}

const samChanges = changesOf(SAM, "Wants a small party.");
const lenaChanges = changesOf(LENA, "Moved to Grace St.");
const OFFLINE = { ok: false, offline: true };

const apiMock = vi.hoisted(() => vi.fn());
vi.mock("@/lib/sync/api.ts", () => ({ api: apiMock }));

function answer(data: unknown) {
  return { ok: true, status: 200, data };
}

beforeAll(unlockTestVault);
beforeEach(() => {
  apiMock.mockReset();
});
afterEach(cleanup);

describe("useChanges", () => {
  it("is loading until the home server answers", () => {
    apiMock.mockReturnValue(new Promise(() => {}));
    const { result } = renderHook(() => useChanges(SAM));
    expect(result.current.loaded).toEqual({ kind: "loading" });
  });

  it.each([
    ["the lines", answer(samChanges), { kind: "ready", data: samChanges }],
    ["offline", OFFLINE, { kind: "offline" }],
    ["missing", { ok: false, offline: false, status: 404 }, { kind: "missing" }],
    ["an error", { ok: false, offline: false, status: 500 }, { kind: "error" }],
    ["an error for a reply that is not changes", answer({ lines: "none" }), { kind: "error" }],
  ])("gives %s", async (_name, reply, loaded) => {
    apiMock.mockResolvedValue(reply);
    const { result } = renderHook(() => useChanges(SAM));
    await waitFor(() => expect(result.current.loaded).toEqual(loaded));
  });

  it("reads the new subject when the path changes", async () => {
    apiMock.mockResolvedValueOnce(answer(samChanges)).mockResolvedValueOnce(answer(lenaChanges));
    const { result, rerender } = renderHook(({ path }) => useChanges(path), {
      initialProps: { path: SAM },
    });
    await waitFor(() => expect(result.current.loaded.kind).toBe("ready"));
    rerender({ path: LENA });
    await waitFor(() =>
      expect(result.current.loaded).toEqual({ kind: "ready", data: lenaChanges }),
    );
  });

  it("reads the lines again when a note changes", async () => {
    const newer = changesOf(SAM, "Eats fish again.");
    apiMock.mockResolvedValueOnce(answer(samChanges)).mockResolvedValue(answer(newer));
    const { result } = renderHook(() => useChanges(SAM));
    await waitFor(() => expect(result.current.loaded).toEqual({ kind: "ready", data: samChanges }));
    await act(() => putNotes([note(SAM, "Friend.")]));
    await waitFor(() => expect(result.current.loaded).toEqual({ kind: "ready", data: newer }));
  });

  it("keeps the lines it has when a later read finds no connection", async () => {
    apiMock.mockResolvedValueOnce(answer(samChanges)).mockResolvedValue(OFFLINE);
    const { result } = renderHook(() => useChanges(SAM));
    await waitFor(() => expect(result.current.loaded.kind).toBe("ready"));
    await act(() => putNotes([note(SAM, "Friend.")]));
    await waitFor(() => expect(apiMock).toHaveBeenCalledTimes(2));
    await act(async () => {});
    expect(result.current.loaded).toEqual({ kind: "ready", data: samChanges });
  });
});
