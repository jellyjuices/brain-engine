import { act, cleanup, render, renderHook } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { clock, stillWave, useLevels, type Heard } from "@/components/voice-recorder/levels.ts";
import { SoundWave } from "@/components/voice-recorder/sound-wave.tsx";

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

const twoPeaks = { level: 0, peaks: [{ height: 0.5 }, { height: 0 }], offset: 0.25 };

function heights(peaks: { height: number }[]) {
  return [...new Set(peaks.map((peak) => peak.height))];
}

function loud(): Heard {
  return { level: 1, swing: 0.5 };
}

describe("SoundWave", () => {
  it("draws one pill per peak with its lift and the slide", () => {
    const { container } = render(<SoundWave wave={twoPeaks} />);
    const root = container.firstChild as HTMLElement;
    const pills = root.querySelectorAll("span");
    expect([
      root.getAttribute("aria-hidden"),
      pills.length,
      pills[0]?.style.getPropertyValue("--lift"),
      root.style.getPropertyValue("--slide"),
      root.style.height,
    ]).toEqual(["true", 2, "50.0%", "0.75", "6rem"]);
  });

  it.each([
    [{}, [false, false]],
    [{ quiet: true }, [true, false]],
    [{ tiny: true }, [false, true]],
  ])("with %o marks quiet and tiny as %o", (props, marks) => {
    const { container } = render(<SoundWave wave={twoPeaks} {...props} />);
    const root = container.firstChild as HTMLElement;
    expect([root.className.includes("isQuiet"), root.className.includes("isTiny")]).toEqual(marks);
  });
});

describe("clock and stillWave", () => {
  it.each([
    [94, "1:34"],
    [5, "0:05"],
    [0, "0:00"],
  ])("clock(%i) is %s", (seconds, shown) => {
    expect(clock(seconds)).toBe(shown);
  });

  it("stillWave makes the count of peaks it is asked for", () => {
    expect(stillWave(0.5, 5).peaks).toHaveLength(5);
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
