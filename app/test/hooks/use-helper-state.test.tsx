import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderHook, waitFor } from "@testing-library/react";
import { useHelperState } from "@/hooks/use-helper-state.ts";

const reply = {
  current: null as
    | {
        ok: true;
        status: number;
        data: { helper: "on" | "off" | "not answering" };
      }
    | {
        ok: false;
        offline: boolean;
        status?: number;
        error?: string;
      }
    | null,
};

const apiMock = vi.hoisted(() => vi.fn(async () => reply.current));

vi.mock("@/lib/sync/api.ts", () => ({
  api: apiMock,
}));

describe("useHelperState", () => {
  beforeEach(() => {
    reply.current = null;
    apiMock.mockClear();
  });

  it("returns null while loading", async () => {
    reply.current = new Promise(() => {}) as never;
    const { result } = renderHook(() => useHelperState());
    expect(result.current).toBeNull();
  });

  it("returns the helper state when the read succeeds", async () => {
    reply.current = { ok: true, status: 200, data: { helper: "on" } };
    const { result } = renderHook(() => useHelperState());
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current).toBe("on");
  });

  it("returns off when the helper is off", async () => {
    reply.current = { ok: true, status: 200, data: { helper: "off" } };
    const { result } = renderHook(() => useHelperState());
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current).toBe("off");
  });

  it("returns not answering when the helper is not answering", async () => {
    reply.current = { ok: true, status: 200, data: { helper: "not answering" } };
    const { result } = renderHook(() => useHelperState());
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current).toBe("not answering");
  });

  it("returns off when the read fails", async () => {
    reply.current = { ok: false, offline: false, status: 500, error: "server error" };
    const { result } = renderHook(() => useHelperState());
    await waitFor(() => expect(result.current).not.toBeNull());
    expect(result.current).toBe("off");
  });

  it("does not set state when unmounted before the read answers", async () => {
    reply.current = new Promise(() => {}) as never;
    const { unmount } = renderHook(() => useHelperState());
    expect(apiMock).toHaveBeenCalledTimes(1);
    unmount();
    reply.current = { ok: true, status: 200, data: { helper: "on" } };
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(apiMock).toHaveBeenCalledTimes(1);
  });
});
