import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useChanges } from "@/hooks/use-changes.ts";
import type { Changes } from "@/lib/sync/changes-api.ts";

const reply = {
  current: null as
    | {
        ok: true;
        status: number;
        data: Changes;
      }
    | {
        ok: false;
        offline: boolean;
        status?: number;
        error?: string;
      }
    | null,
};

const notesRef = vi.hoisted(() => ({ current: [] as never[] }));

const apiMock = vi.hoisted(() => vi.fn(async () => reply.current));

vi.mock("@/lib/sync/api.ts", () => ({
  api: apiMock,
}));

vi.mock("@/hooks/use-notes.ts", () => ({
  useNotes: () => notesRef.current,
}));

describe("useChanges", () => {
  beforeEach(() => {
    reply.current = null;
    notesRef.current = [];
    apiMock.mockClear();
  });

  it("returns undefined while loading", async () => {
    reply.current = new Promise(() => {}) as never;
    const { result } = renderHook(() => useChanges("test.md"));
    expect(result.current).toBeUndefined();
  });

  it.each([
    {
      name: "the data when the read succeeds",
      answer: { ok: true as const, status: 200, data: { lines: [], since: "", after: 0 } },
      shown: { lines: [], since: "", after: 0 },
    },
    {
      name: "null when the read fails",
      answer: { ok: false as const, offline: false, status: 404, error: "not found" },
      shown: null,
    },
  ])("returns $name", async ({ answer, shown }) => {
    reply.current = answer;
    const { result } = renderHook(() => useChanges("test.md"));
    await waitFor(() => expect(result.current).toEqual(shown));
  });

  it("returns undefined when path is null", () => {
    const { result } = renderHook(() => useChanges(null));
    expect(result.current).toBeUndefined();
  });

  it("refetches when path changes", async () => {
    reply.current = {
      ok: true,
      status: 200,
      data: {
        lines: [{ date: "2026-01-01", text: "A", path: "a.md", origin: "you" }],
        since: "2026-01-01",
        after: 0,
      },
    };
    const { result, rerender } = renderHook(({ p }) => useChanges(p), {
      initialProps: { p: "a.md" },
    });
    await waitFor(() => expect(result.current).not.toBeUndefined());
    expect(result.current).toEqual({
      lines: [{ date: "2026-01-01", text: "A", path: "a.md", origin: "you" }],
      since: "2026-01-01",
      after: 0,
    });

    reply.current = {
      ok: true,
      status: 200,
      data: {
        lines: [{ date: "2026-02-02", text: "B", path: "b.md", origin: "helper" }],
        since: "",
        after: 1,
      },
    };
    rerender({ p: "b.md" });
    await waitFor(() => {
      expect(result.current).toEqual({
        lines: [{ date: "2026-02-02", text: "B", path: "b.md", origin: "helper" }],
        since: "",
        after: 1,
      });
    });
  });
});
