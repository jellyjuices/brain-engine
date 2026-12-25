import { act, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clock, useLevels, type Heard } from "@/components/voice-recorder/levels.ts";

afterEach(() => {
  vi.useRealTimers();
});

function heights(peaks: { height: number }[]) {
  return [...new Set(peaks.map((peak) => peak.height))];
}

function loud(): Heard {
  return { level: 1, swing: 0.5 };
}

describe("clock", () => {
  it.each([
    [94, "1:34"],
    [5, "0:05"],
    [0, "0:00"],
  ])("clock(%i) is %s", (seconds, shown) => {
    expect(clock(seconds)).toBe(shown);
  });
});

describe("useLevels", () => {
  it("keeps 97 flat peaks before the first peak lands", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useLevels(loud, false));
    act(() => vi.advanceTimersByTime(40));
    expect([result.current.peaks.length, heights(result.current.peaks)]).toEqual([97, [0]]);
  });

  it("puts a new peak at the front once the slide is whole", () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useLevels(loud, false));
    act(() => vi.advanceTimersByTime(160));
    expect(result.current.offset).toBe(0);
    expect(result.current.peaks[0]?.height).toBeCloseTo(0.4737, 3);
  });

  it.each([
    ["paused", loud, true],
    ["with no reader", null, false],
  ] as const)("stays flat when %s", (_, read, paused) => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useLevels(read, paused));
    act(() => vi.advanceTimersByTime(400));
    expect(heights(result.current.peaks)).toEqual([0]);
  });
});
