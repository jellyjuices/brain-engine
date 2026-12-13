import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { copy } from "@/content/index.ts";

const frames: FrameRequestCallback[] = [];
const tops: Record<string, number> = { "Run far": 200, "Sleep well": 316, "Read more": 432 };

function tileRect(this: HTMLElement) {
  const top = tops[this.textContent ?? ""] ?? 0;
  return DOMRect.fromRect({ x: 0, y: top, width: 300, height: 100 });
}

function flushFrames() {
  act(() => {
    for (const frame of frames.splice(0)) frame(0);
  });
}

beforeEach(() => {
  frames.length = 0;
  vi.stubGlobal("requestAnimationFrame", (frame: FrameRequestCallback) => frames.push(frame));
  vi.spyOn(HTMLElement.prototype, "getBoundingClientRect").mockImplementation(tileRect);
  HTMLElement.prototype.setPointerCapture ??= vi.fn();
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

function draw(onReorder = vi.fn()) {
  render(
    <ReorderList items={goals} keyOf={(g) => g.path} labelOf={(g) => g.title} onReorder={onReorder}>
      {(g) => <p>{g.title}</p>}
    </ReorderList>,
  );
  return onReorder;
}

function shown() {
  return screen.getAllByRole("paragraph").map((p) => p.textContent);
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
    render(
      <ReorderList
        items={[goals[0]!]}
        keyOf={(g) => g.path}
        labelOf={(g) => g.title}
        onReorder={vi.fn()}
      >
        {(g) => <p>{g.title}</p>}
      </ReorderList>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
