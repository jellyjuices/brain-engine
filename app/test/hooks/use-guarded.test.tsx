import { act, renderHook } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { useGuarded } from "@/hooks/use-guarded.ts";

describe("useGuarded", () => {
  it("stays busy after a saved run that asks to, so a late tap writes nothing", async () => {
    const { result } = renderHook(() => useGuarded());
    await act(() => result.current.run(async () => true, { stayBusy: Boolean }));
    const late = await act(() => result.current.run(async () => "second write"));
    expect(result.current.busy).toBe(true);
    expect(late).toBeUndefined();
  });

  it("comes back after a failed run even when it asks to stay busy on success", async () => {
    const { result } = renderHook(() => useGuarded());
    await act(() => result.current.run(async () => false, { stayBusy: Boolean }));
    expect(result.current.busy).toBe(false);
  });

  it("comes back after a run that does not ask to stay busy", async () => {
    const { result } = renderHook(() => useGuarded());
    await act(() => result.current.run(async () => true));
    expect(result.current.busy).toBe(false);
  });
});
