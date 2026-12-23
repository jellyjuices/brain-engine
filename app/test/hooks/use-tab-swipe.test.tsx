import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OWN_SWIPE, useTabSwipe } from "@/hooks/use-tab-swipe.ts";

const VIEWS = ["a", "b", "c"] as const;

function Area({
  value,
  onChange,
  onDrag,
}: {
  value: (typeof VIEWS)[number];
  onChange: () => void;
  onDrag?: (dx: number | null) => void;
}) {
  const swipe = useTabSwipe(VIEWS, value, onChange, onDrag);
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
  fireEvent.pointerMove(target, { pointerId: 1, clientX: 200 + dx, clientY: 200 + dy });
  fireEvent.pointerUp(target, { pointerId: 1, clientX: 200 + dx, clientY: 200 + dy });
}

function dragWithMove(target: HTMLElement, steps: { dx: number; dy?: number }[]) {
  fireEvent.pointerDown(target, {
    button: 0,
    isPrimary: true,
    pointerId: 1,
    clientX: 200,
    clientY: 200,
  });
  for (const step of steps) {
    const dy = step.dy ?? 0;
    fireEvent.pointerMove(target, {
      pointerId: 1,
      clientX: 200 + step.dx,
      clientY: 200 + dy,
    });
  }
  const last = steps[steps.length - 1]!;
  fireEvent.pointerUp(target, {
    pointerId: 1,
    clientX: 200 + last.dx,
    clientY: 200 + (last.dy ?? 0),
  });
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

  it("calls onDrag with the dx after a move of 40 px to the left", () => {
    const onDrag = vi.fn();
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} onDrag={onDrag} />);
    const target = screen.getByTestId("area");
    fireEvent.pointerDown(target, {
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    });
    fireEvent.pointerMove(target, {
      pointerId: 1,
      clientX: 160,
      clientY: 200,
    });
    expect(onDrag).toHaveBeenCalledWith(-40);
  });

  it("does not call onDrag after a move of 5 px", () => {
    const onDrag = vi.fn();
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} onDrag={onDrag} />);
    const target = screen.getByTestId("area");
    fireEvent.pointerDown(target, {
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    });
    fireEvent.pointerMove(target, {
      pointerId: 1,
      clientX: 195,
      clientY: 200,
    });
    expect(onDrag).not.toHaveBeenCalled();
  });

  it("does not call onDrag for a mostly vertical move", () => {
    const onDrag = vi.fn();
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} onDrag={onDrag} />);
    const target = screen.getByTestId("area");
    fireEvent.pointerDown(target, {
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    });
    fireEvent.pointerMove(target, {
      pointerId: 1,
      clientX: 180,
      clientY: 260,
    });
    expect(onDrag).not.toHaveBeenCalled();
  });

  it("calls onDrag with null on pointer up after a locked drag", () => {
    const onDrag = vi.fn();
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} onDrag={onDrag} />);
    dragWithMove(screen.getByTestId("area"), [{ dx: -40 }, { dx: -80 }]);
    expect(onDrag).toHaveBeenLastCalledWith(null);
  });

  it("calls onDrag with null on pointer cancel after a locked drag", () => {
    const onDrag = vi.fn();
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} onDrag={onDrag} />);
    const target = screen.getByTestId("area");
    fireEvent.pointerDown(target, {
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    });
    fireEvent.pointerMove(target, {
      pointerId: 1,
      clientX: 160,
      clientY: 200,
    });
    fireEvent.pointerCancel(target, {
      pointerId: 1,
      clientX: 160,
      clientY: 200,
    });
    expect(onDrag).toHaveBeenLastCalledWith(null);
  });

  it("does not call onDrag when the drag starts on an element with its own swipe", () => {
    const onDrag = vi.fn();
    const onChange = vi.fn();
    render(<Area value="b" onChange={onChange} onDrag={onDrag} />);
    const target = screen.getByTestId("row");
    fireEvent.pointerDown(target, {
      button: 0,
      isPrimary: true,
      pointerId: 1,
      clientX: 200,
      clientY: 200,
    });
    fireEvent.pointerMove(target, {
      pointerId: 1,
      clientX: 160,
      clientY: 200,
    });
    expect(onDrag).not.toHaveBeenCalled();
  });
});
