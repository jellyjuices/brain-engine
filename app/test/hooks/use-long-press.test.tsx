import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useLongPress } from "@/hooks/use-long-press.ts";

interface TargetProps {
  onLongPress: () => void;
  onTap?: () => void;
  onOther?: () => void;
}

function Target({ onLongPress, onTap, onOther }: TargetProps) {
  const hold = useLongPress(onLongPress);
  return (
    <>
      <button {...hold.handlers} onClick={onTap}>
        Hold
      </button>
      <button onClick={onOther}>Other</button>
    </>
  );
}

beforeEach(() => vi.useFakeTimers());
afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe("useLongPress", () => {
  it("fires once when a touch hold is followed by the browser context menu", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByRole("button", { name: "Hold" });
    fireEvent.pointerDown(target, { button: 0 });
    act(() => void vi.advanceTimersByTime(500));
    fireEvent.contextMenu(target);
    expect(onLongPress).toHaveBeenCalledOnce();
  });

  it("fires on a right click", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    fireEvent.contextMenu(screen.getByRole("button", { name: "Hold" }));
    expect(onLongPress).toHaveBeenCalledOnce();
  });

  it("does not fire when the pointer lifts early", () => {
    const onLongPress = vi.fn();
    render(<Target onLongPress={onLongPress} />);
    const target = screen.getByRole("button", { name: "Hold" });
    fireEvent.pointerDown(target, { button: 0 });
    fireEvent.pointerUp(target);
    act(() => void vi.advanceTimersByTime(600));
    expect(onLongPress).not.toHaveBeenCalled();
  });
});

function draw() {
  const seen: string[] = [];
  render(
    <Target
      onLongPress={() => seen.push("menu")}
      onTap={() => seen.push("Hold")}
      onOther={() => seen.push("Other")}
    />,
  );
  const row = screen.getByRole("button", { name: "Hold" });
  const other = screen.getByRole("button", { name: "Other" });
  return { row, other, seen };
}

function wait(ms: number) {
  act(() => void vi.advanceTimersByTime(ms));
}

function holdDown(row: HTMLElement) {
  fireEvent.pointerDown(row, { button: 0 });
  wait(500);
}

function tap(target: HTMLElement) {
  fireEvent.pointerDown(target, { button: 0 });
  fireEvent.pointerUp(target);
  fireEvent.click(target);
}

describe("the tap at the end of a hold", () => {
  it.each(["row", "other"] as const)("does nothing when it lands on the %s button", (place) => {
    const shown = draw();
    holdDown(shown.row);
    fireEvent.pointerUp(shown[place]);
    fireEvent.click(shown[place]);
    expect(shown.seen).toEqual(["menu"]);
  });

  it("does nothing when the browser context menu came before the end of the hold time", () => {
    const { row, other, seen } = draw();
    fireEvent.pointerDown(row, { button: 0 });
    fireEvent.contextMenu(row);
    fireEvent.pointerUp(other);
    fireEvent.click(other);
    expect(seen).toEqual(["menu"]);
  });

  it("does nothing after a long hold", () => {
    const { row, other, seen } = draw();
    holdDown(row);
    wait(5000);
    fireEvent.pointerUp(other);
    fireEvent.click(other);
    expect(seen).toEqual(["menu"]);
  });
});

describe("a tap after a hold", () => {
  it.each([
    { place: "row", tapped: "Hold" },
    { place: "other", tapped: "Other" },
  ] as const)("works on $tapped once the first tap is gone", ({ place, tapped }) => {
    const shown = draw();
    holdDown(shown.row);
    fireEvent.pointerUp(shown.other);
    fireEvent.click(shown.other);
    fireEvent.click(shown[place]);
    expect(shown.seen).toEqual(["menu", tapped]);
  });

  it("works at once when the hold ended with no tap", () => {
    const { row, other, seen } = draw();
    holdDown(row);
    fireEvent.pointerUp(row);
    tap(other);
    expect(seen).toEqual(["menu", "Other"]);
  });

  it("works from a screen reader when the hold ended with no tap", () => {
    const { row, other, seen } = draw();
    holdDown(row);
    fireEvent.pointerUp(row);
    wait(500);
    fireEvent.click(other);
    expect(seen).toEqual(["menu", "Other"]);
  });

  it("works from the keyboard while the finger is still down", () => {
    const { row, other, seen } = draw();
    holdDown(row);
    fireEvent.keyDown(other, { key: "Enter" });
    fireEvent.click(other);
    expect(seen).toEqual(["menu", "Other"]);
  });

  it("works when the pointer was cancelled", () => {
    const { row, seen } = draw();
    holdDown(row);
    fireEvent.pointerCancel(row);
    fireEvent.click(row);
    expect(seen).toEqual(["menu", "Hold"]);
  });

  it("works after a mouse right-click", () => {
    const { row, other, seen } = draw();
    fireEvent.pointerDown(row, { button: 2 });
    fireEvent.contextMenu(row);
    fireEvent.pointerUp(row, { button: 2 });
    fireEvent.click(other);
    expect(seen).toEqual(["menu", "Other"]);
  });

  it("works after the menu key", () => {
    const { row, other, seen } = draw();
    fireEvent.contextMenu(row);
    fireEvent.click(other);
    expect(seen).toEqual(["menu", "Other"]);
  });
});
