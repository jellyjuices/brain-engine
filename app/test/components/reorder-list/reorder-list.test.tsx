import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { copy } from "@/content/index.ts";

const frames = new Map<number, FrameRequestCallback>();
const held = new Set<number>();
let lastFrame = 0;
const tops: Record<string, number> = { "Run far": 200, "Sleep well": 316, "Read more": 432 };

function tileRect(this: HTMLElement) {
  const top = tops[this.textContent ?? ""] ?? 0;
  return DOMRect.fromRect({ x: 0, y: top, width: 300, height: 100 });
}

function flushFrames() {
  const due = [...frames.values()];
  frames.clear();
  act(() => {
    for (const frame of due) frame(0);
  });
}

function requestFrame(frame: FrameRequestCallback) {
  lastFrame += 1;
  frames.set(lastFrame, frame);
  return lastFrame;
}

function page() {
  return document.scrollingElement ?? document.documentElement;
}

beforeEach(() => {
  frames.clear();
  held.clear();
  page().scrollTop = 500;
  vi.stubGlobal("requestAnimationFrame", requestFrame);
  vi.stubGlobal("cancelAnimationFrame", (id: number) => frames.delete(id));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(tileRect);
  HTMLElement.prototype.setPointerCapture = (id) => void held.add(id);
  HTMLElement.prototype.hasPointerCapture = (id) => held.has(id);
  HTMLElement.prototype.releasePointerCapture = (id) => void held.delete(id);
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function dragRunFar(toY: number) {
  const handle = screen.getByRole("button", { name: copy.common.move("Run far") });
  fireEvent.pointerDown(handle, { pointerId: 1, button: 0, clientX: 280, clientY: 210 });
  fireEvent.pointerMove(handle, { pointerId: 1, clientX: 280, clientY: toY });
  flushFrames();
  return handle;
}

const goals = [
  { path: "goals/run-far.md", title: "Run far" },
  { path: "goals/sleep-well.md", title: "Sleep well" },
  { path: "goals/read-more.md", title: "Read more" },
];

function list(items: typeof goals, onReorder: (keys: string[]) => void) {
  return (
    <ReorderList items={items} keyOf={(g) => g.path} labelOf={(g) => g.title} onReorder={onReorder}>
      {(g) => <p>{g.title}</p>}
    </ReorderList>
  );
}

function draw(onReorder = vi.fn()) {
  render(list(goals, onReorder));
  return onReorder;
}

function shown() {
  return screen.getAllByRole("paragraph").map((p) => p.textContent);
}

function offsets() {
  return screen.getAllByRole("paragraph").map((p) => p.parentElement?.style.translate);
}

const BOTTOM_EDGE = window.innerHeight - 5;
const TOP_EDGE = 5;
const MIDDLE = 330;

function scrolledBy(frameCount: number) {
  const before = page().scrollTop;
  Array.from({ length: frameCount }).forEach(flushFrames);
  return page().scrollTop - before;
}

describe("ReorderList", () => {
  it("Arrow Down on a handle moves the item one place down and sends the new order", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    screen.getByRole("button", { name: copy.common.move("Run far") }).focus();
    await user.keyboard("{ArrowDown}");
    expect([shown(), onReorder.mock.calls]).toEqual([
      ["Sleep well", "Run far", "Read more"],
      [[["goals/sleep-well.md", "goals/run-far.md", "goals/read-more.md"]]],
    ]);
  });

  it("Arrow Up on the first item changes nothing", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    screen.getByRole("button", { name: copy.common.move("Run far") }).focus();
    await user.keyboard("{ArrowUp}");
    expect([shown(), onReorder.mock.calls]).toEqual([["Run far", "Sleep well", "Read more"], []]);
  });

  it("dragging a tile past the next tile's middle and letting go sends the new order", () => {
    const onReorder = draw();
    const handle = dragRunFar(330);
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect([shown(), onReorder.mock.calls]).toEqual([
      ["Sleep well", "Run far", "Read more"],
      [[["goals/sleep-well.md", "goals/run-far.md", "goals/read-more.md"]]],
    ]);
  });

  it("dragging a tile not yet past the next tile's middle keeps the order", () => {
    const onReorder = draw();
    const handle = dragRunFar(300);
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect([shown(), onReorder.mock.calls]).toEqual([["Run far", "Sleep well", "Read more"], []]);
  });

  it("a drag the browser cancels keeps the order", () => {
    const onReorder = draw();
    const handle = dragRunFar(450);
    fireEvent.pointerCancel(handle, { pointerId: 1 });
    expect([shown(), onReorder.mock.calls]).toEqual([["Run far", "Sleep well", "Read more"], []]);
  });

  it("one item has no handle", () => {
    render(list(goals.slice(0, 1), vi.fn()));
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("Escape mid-drag puts every tile back and sends nothing, with the focus elsewhere", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    const handle = dragRunFar(450);
    const midDrag = offsets();
    await user.keyboard("{Escape}");
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect({ midDrag, after: offsets(), order: shown(), sent: onReorder.mock.calls }).toEqual({
      midDrag: ["0px 240px", "0px -116px", "0px -116px"],
      after: ["", "", ""],
      order: ["Run far", "Sleep well", "Read more"],
      sent: [],
    });
  });

  it("a list that goes away mid-drag leaves no frame, no held pointer and no error", async () => {
    const user = userEvent.setup();
    const errors = vi.spyOn(console, "error").mockImplementation(() => {});
    const onReorder = vi.fn();
    const { unmount } = render(list(goals, onReorder));
    dragRunFar(BOTTOM_EDGE);
    const midDrag = { frames: frames.size, held: [...held] };
    unmount();
    const after = { frames: frames.size, held: [...held] };
    await user.keyboard("{Escape}");
    expect({ midDrag, after, errors: errors.mock.calls, sent: onReorder.mock.calls }).toEqual({
      midDrag: { frames: 1, held: [1] },
      after: { frames: 0, held: [] },
      errors: [],
      sent: [],
    });
  });

  it.each([
    { gone: "another item", left: goals.slice(0, 2), order: ["Run far", "Sleep well"] },
    { gone: "the dragged item", left: goals.slice(1), order: ["Sleep well", "Read more"] },
  ])("$gone leaving mid-drag ends the drag and sends nothing", ({ left, order }) => {
    const onReorder = vi.fn();
    const { rerender } = render(list(goals, onReorder));
    const handle = dragRunFar(BOTTOM_EDGE);
    rerender(list(left, onReorder));
    const after = { frames: frames.size, held: [...held], offsets: offsets() };
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect({ after, order: shown(), sent: onReorder.mock.calls }).toEqual({
      after: { frames: 0, held: [], offsets: ["", ""] },
      order,
      sent: [],
    });
  });

  it("a redraw with the same items mid-drag keeps the drag going", () => {
    const onReorder = vi.fn();
    const { rerender } = render(list(goals, onReorder));
    const handle = dragRunFar(MIDDLE);
    rerender(list([...goals], onReorder));
    fireEvent.pointerUp(handle, { pointerId: 1 });
    expect(onReorder.mock.calls).toEqual([
      [["goals/sleep-well.md", "goals/run-far.md", "goals/read-more.md"]],
    ]);
  });

  it.each([
    { where: "near the bottom edge scrolls down", y: BOTTOM_EDGE, direction: 1 },
    { where: "near the top edge scrolls up", y: TOP_EDGE, direction: -1 },
    { where: "in the middle does not scroll", y: MIDDLE, direction: 0 },
  ])("holding a tile $where", ({ y, direction }) => {
    draw();
    dragRunFar(y);
    expect(Math.sign(scrolledBy(3))).toBe(direction);
  });

  it.each([
    { how: "a drop", stop: (handle: HTMLElement) => fireEvent.pointerUp(handle, { pointerId: 1 }) },
    {
      how: "a cancel by the browser",
      stop: (handle: HTMLElement) => fireEvent.pointerCancel(handle, { pointerId: 1 }),
    },
    { how: "Escape", stop: () => fireEvent.keyDown(document.body, { key: "Escape" }) },
    { how: "the list going away", stop: () => cleanup() },
  ])("the edge scroll stops on $how", ({ stop }) => {
    draw();
    const handle = dragRunFar(BOTTOM_EDGE);
    const holding = scrolledBy(2);
    stop(handle);
    expect([Math.sign(holding), scrolledBy(3), frames.size]).toEqual([1, 0, 0]);
  });
});
