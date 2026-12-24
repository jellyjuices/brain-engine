import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { GOALS, READ, RUN, SLEEP, handleOf, listOf, shown } from "./reorder-list-setup.tsx";

const FINGER = 1;
const SECOND_FINGER = 2;
const MIDDLE = 384;
const NEAR_TOP = 10;
const NEAR_BOTTOM = 760;
const SCROLL_END = 400;
const OLD_ORDER = ["Run far", "Sleep well", "Read more"];
const tops: Record<string, number> = { "Run far": 200, "Sleep well": 316, "Read more": 432 };

function rectOf(this: HTMLElement) {
  const top = tops[this.textContent];
  return top === undefined
    ? DOMRect.fromRect({ x: 0, y: 0, width: 300, height: 768 })
    : DOMRect.fromRect({ x: 0, y: top, width: 300, height: 100 });
}

function screenOf(list: React.ReactNode) {
  return <main style={{ overflowY: "auto" }}>{list}</main>;
}

function openList(onReorder = vi.fn()) {
  const { rerender } = render(screenOf(listOf(GOALS, onReorder)));
  return {
    onReorder,
    show: (items: typeof GOALS) => rerender(screenOf(listOf(items, onReorder))),
    close: () => rerender(screenOf(null)),
  };
}

function scroller() {
  return screen.getByRole("main");
}

function frames(count: number) {
  act(() => Array.from({ length: count }).forEach(() => vi.advanceTimersToNextFrame()));
}

function press(pointerId = FINGER) {
  const handle = handleOf(RUN);
  fireEvent.pointerDown(handle, { pointerId, button: 0, clientX: 280, clientY: 210 });
  return handle;
}

function moveTo(clientY: number, pointerId = FINGER) {
  fireEvent.pointerMove(handleOf(RUN), { pointerId, clientX: 280, clientY });
}

function dragTo(clientY: number) {
  const handle = press();
  moveTo(clientY);
  frames(1);
  return handle;
}

function letGo(pointerId = FINGER) {
  fireEvent.pointerUp(handleOf(RUN), { pointerId });
}

function shifts() {
  return screen.getAllByRole("paragraph").map((p) => p.parentElement?.style.translate);
}

beforeEach(() => {
  vi.useFakeTimers({ toFake: ["requestAnimationFrame", "cancelAnimationFrame"] });
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(rectOf);
  vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(768 + SCROLL_END);
  vi.spyOn(HTMLElement.prototype, "clientHeight", "get").mockReturnValue(768);
});

afterEach(() => {
  cleanup();
  vi.useRealTimers();
  vi.restoreAllMocks();
});

describe("a drag", () => {
  it("moves the tile with the finger and slides the passed tile into its place", () => {
    openList();
    dragTo(330);
    expect(shifts()).toEqual(["0px 120px", "0px -116px", ""]);
  });

  it("past the middle of the next tile saves the new order on let go", () => {
    const { onReorder } = openList();
    dragTo(330);
    letGo();
    expect([shown(), onReorder.mock.calls]).toEqual([
      ["Sleep well", "Run far", "Read more"],
      [[[SLEEP.path, RUN.path, READ.path]]],
    ]);
  });

  it("not yet past the middle of the next tile saves nothing", () => {
    const { onReorder } = openList();
    dragTo(300);
    letGo();
    expect([shown(), onReorder.mock.calls]).toEqual([OLD_ORDER, []]);
  });

  it("let go before the next frame still counts the last move", () => {
    const { onReorder } = openList();
    press();
    moveTo(450);
    letGo();
    expect(onReorder.mock.calls).toEqual([[[SLEEP.path, READ.path, RUN.path]]]);
  });

  it("leaves no tile shifted after let go", () => {
    openList();
    dragTo(330);
    letGo();
    expect(shifts()).toEqual(["", "", ""]);
  });

  it("follows a scroll made while the finger is still", () => {
    openList();
    dragTo(MIDDLE);
    scroller().scrollTop = 50;
    fireEvent.scroll(scroller());
    frames(1);
    expect(shifts()[0]).toBe("0px 224px");
  });
});

describe("a drag that stops early", () => {
  it("Escape brings the old order back and a later let go saves nothing", async () => {
    const user = userEvent.setup();
    const { onReorder } = openList();
    dragTo(450);
    await user.keyboard("{Escape}");
    letGo();
    expect([shown(), shifts(), onReorder.mock.calls]).toEqual([OLD_ORDER, ["", "", ""], []]);
  });

  it("Escape lets go of the finger, so a later move shifts nothing", async () => {
    const user = userEvent.setup();
    openList();
    const handle = dragTo(450);
    await user.keyboard("{Escape}");
    moveTo(500);
    frames(1);
    expect([shifts(), handle.hasPointerCapture(FINGER)]).toEqual([["", "", ""], false]);
  });

  it.each([
    { name: "a pointer cancel", stop: fireEvent.pointerCancel },
    { name: "a lost pointer capture", stop: fireEvent.lostPointerCapture },
  ])("$name brings the old order back and saves nothing", ({ stop }) => {
    const { onReorder } = openList();
    stop(dragTo(450), { pointerId: FINGER });
    expect([shown(), shifts(), onReorder.mock.calls]).toEqual([OLD_ORDER, ["", "", ""], []]);
  });
});

describe("a second finger during a drag", () => {
  it("does not move the tile", () => {
    openList();
    dragTo(330);
    moveTo(600, SECOND_FINGER);
    frames(1);
    expect(shifts()[0]).toBe("0px 120px");
  });

  it("does not end the drag", () => {
    const { onReorder } = openList();
    dragTo(330);
    letGo(SECOND_FINGER);
    moveTo(450);
    letGo();
    expect(onReorder.mock.calls).toEqual([[[SLEEP.path, READ.path, RUN.path]]]);
  });

  it("on another handle does not take over the drag", () => {
    openList();
    dragTo(330);
    fireEvent.pointerDown(handleOf(READ), { pointerId: SECOND_FINGER, button: 0, clientY: 450 });
    expect(shifts()).toEqual(["0px 120px", "0px -116px", ""]);
  });
});

describe("a list that changes during a drag", () => {
  it("stops the drag when an item goes away, and let go saves nothing", () => {
    const { onReorder, show } = openList();
    dragTo(330);
    show([RUN, READ]);
    letGo();
    expect([shown(), shifts(), onReorder.mock.calls]).toEqual([
      ["Run far", "Read more"],
      ["", ""],
      [],
    ]);
  });

  it("stops the drag when the dragged item goes away", () => {
    const { show } = openList();
    dragTo(330);
    show([SLEEP, READ]);
    expect([shown(), shifts(), vi.getTimerCount()]).toEqual([
      ["Sleep well", "Read more"],
      ["", ""],
      0,
    ]);
  });

  it("shows a new order from the home server only after a cancel", () => {
    const { show } = openList();
    const handle = dragTo(330);
    show([READ, RUN, SLEEP]);
    const during = shown();
    fireEvent.pointerCancel(handle, { pointerId: FINGER });
    expect([during, shown()]).toEqual([OLD_ORDER, ["Read more", "Run far", "Sleep well"]]);
  });
});

describe("a list that goes away during a drag", () => {
  it("leaves no frame waiting", () => {
    const { close } = openList();
    dragTo(NEAR_BOTTOM);
    const waiting = vi.getTimerCount();
    close();
    expect([waiting, vi.getTimerCount()]).toEqual([1, 0]);
  });

  it("no longer listens to the scroll of the page", () => {
    const { close } = openList();
    dragTo(MIDDLE);
    close();
    fireEvent.scroll(scroller());
    expect(vi.getTimerCount()).toBe(0);
  });

  it("lets go of the finger and clears the tile styles", () => {
    const { close } = openList();
    const handle = dragTo(330);
    const tile = handle.parentElement;
    close();
    expect([handle.hasPointerCapture(FINGER), tile?.style.cssText]).toEqual([false, ""]);
  });
});

describe("edge scroll", () => {
  it.each([
    { name: "near the bottom edge scrolls down", y: NEAR_BOTTOM, direction: 1 },
    { name: "near the top edge scrolls up", y: NEAR_TOP, direction: -1 },
    { name: "in the middle does not scroll", y: MIDDLE, direction: 0 },
  ])("a finger held $name", ({ y, direction }) => {
    openList();
    scroller().scrollTop = 200;
    dragTo(y);
    frames(4);
    expect(Math.sign(scroller().scrollTop - 200)).toBe(direction);
  });

  it("stops when the finger moves away from the edge", () => {
    openList();
    dragTo(NEAR_BOTTOM);
    moveTo(MIDDLE);
    frames(1);
    const stopped = scroller().scrollTop;
    frames(5);
    expect([scroller().scrollTop, vi.getTimerCount()]).toEqual([stopped, 0]);
  });

  it("stops at the end of the page as it was before the drag", () => {
    openList();
    dragTo(NEAR_BOTTOM);
    vi.spyOn(HTMLElement.prototype, "scrollHeight", "get").mockReturnValue(5000);
    frames(100);
    expect([scroller().scrollTop, vi.getTimerCount()]).toEqual([SCROLL_END, 0]);
  });

  it("stops when the drag ends", () => {
    openList();
    dragTo(NEAR_BOTTOM);
    letGo();
    const stopped = scroller().scrollTop;
    frames(5);
    expect([scroller().scrollTop, vi.getTimerCount()]).toEqual([stopped, 0]);
  });
});
