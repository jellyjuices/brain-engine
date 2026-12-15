import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OWN_SWIPE, useTabSwipe } from "@/hooks/use-tab-swipe.ts";

const VIEWS = ["a", "b", "c"] as const;

function Area({ value, onChange }: { value: (typeof VIEWS)[number]; onChange: () => void }) {
  const swipe = useTabSwipe(VIEWS, value, onChange);
  return (
    <div data-testid="area" {...swipe}>
      <p>Text</p>
      <div data-testid="row" {...OWN_SWIPE}>
        Row
      </div>
    </div>
  );
}

function drag(target: HTMLElement, dx: number, dy = 0) {
  fireEvent.pointerDown(target, {
    button: 0,
    isPrimary: true,
    pointerId: 1,
    clientX: 200,
    clientY: 200,
  });
  fireEvent.pointerUp(target, { pointerId: 1, clientX: 200 + dx, clientY: 200 + dy });
}

afterEach(cleanup);

describe("useTabSwipe", () => {
  it("moves to the next view on a left swipe", () => {
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} />);
    drag(screen.getByText("Text"), -100);
    expect(onChange).toHaveBeenCalledWith("c");
  });

  it("moves to the last view on a right swipe", () => {
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} />);
    drag(screen.getByTestId("area"), 100);
    expect(onChange).toHaveBeenCalledWith("a");
  });

  it("stops at the ends", () => {
    const onChange = vi.fn();
    render(<Area value="c" onChange={onChange} />);
    drag(screen.getByTestId("area"), -100);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("ignores a short or mostly vertical move", () => {
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} />);
    drag(screen.getByTestId("area"), -30);
    drag(screen.getByTestId("area"), -80, 100);
    expect(onChange).not.toHaveBeenCalled();
  });

  it("ignores a swipe that starts on an element with its own swipe", () => {
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} />);
    drag(screen.getByTestId("row"), -100);
    expect(onChange).not.toHaveBeenCalled();
  });
});
