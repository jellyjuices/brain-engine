import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLiveWords } from "@/components/add-panel/use-live-words.ts";
import { liveText } from "@/lib/flows/add/voice-flow.ts";
import type { Recording } from "@/lib/platform/recorder.ts";

vi.mock("@/lib/flows/add/voice-flow.ts", () => ({ liveText: vi.fn() }));

const taken = { current: {} as Recording };
const ask = vi.mocked(liveText);

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  vi.useRealTimers();
  ask.mockReset();
});

async function tick(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

describe("useLiveWords", () => {
  it("shows the words of a piece, then lets them go", async () => {
    ask.mockResolvedValueOnce("call Mika").mockResolvedValue("");
    const { result } = renderHook(() => useLiveWords(taken, true));
    await tick(4000);
    const shown = result.current.map((word) => word.text);
    await tick(5000);
    expect([shown, result.current.length]).toEqual([["call", "Mika"], 0]);
  });

  it("asks one piece at a time", async () => {
    ask.mockReturnValue(new Promise(() => {}));
    renderHook(() => useLiveWords(taken, true));
    await tick(12000);
    expect(ask).toHaveBeenCalledTimes(1);
  });

  it("shows nothing when a piece fails", async () => {
    ask.mockResolvedValue("");
    const { result } = renderHook(() => useLiveWords(taken, true));
    await tick(8000);
    expect(result.current).toEqual([]);
  });

  it("drops an answer that comes after the recording ends", async () => {
    let answer!: (text: string) => void;
    ask.mockReturnValue(new Promise((resolve) => (answer = resolve)));
    const { result, rerender } = renderHook(({ on }) => useLiveWords(taken, on), {
      initialProps: { on: true },
    });
    await tick(4000);
    rerender({ on: false });
    await act(async () => answer("late words"));
    expect(result.current).toEqual([]);
  });

  it("asks nothing while it is not recording", async () => {
    renderHook(() => useLiveWords(taken, false));
    await tick(9000);
    expect(ask).not.toHaveBeenCalled();
  });
});
