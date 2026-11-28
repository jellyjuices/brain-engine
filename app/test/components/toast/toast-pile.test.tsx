import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";

const undone: string[] = [];
const taps: string[] = [];
let user: ReturnType<typeof userEvent.setup>;

const stack = [
  { message: "Added to Inbox", detail: "Call the dentist" },
  { message: "Moved to Garden", detail: "Buy tomato stakes" },
  { message: "Done", detail: "Renew bus pass" },
];

function addThree() {
  act(() => {
    for (const { message, detail } of stack) {
      toast(message, { detail, action: { label: "Undo", onClick: () => undone.push(message) } });
    }
  });
}

function reachableUndos() {
  return screen
    .getAllByRole("button", { name: /^Undo:/ })
    .filter((button) => !button.closest("[inert]"))
    .map((button) => button.getAttribute("aria-label"));
}

function shown() {
  return stack.map((s) => s.message).filter((message) => screen.queryByText(message));
}

function front() {
  return screen.getByText("Renew bus pass").closest("li") as HTMLElement;
}

function swipe(from: { x: number; y: number }, to: { x: number; y: number }) {
  const target = front();
  fireEvent.pointerDown(target, { clientX: from.x, clientY: from.y, pointerId: 1, button: 0 });
  fireEvent.pointerMove(target, { clientX: to.x, clientY: to.y, pointerId: 1 });
  fireEvent.pointerUp(target, { clientX: to.x, clientY: to.y, pointerId: 1 });
  fireEvent.click(target);
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
  user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  vi.setSystemTime(new Date("2026-03-04T09:00:00Z"));
  undone.length = 0;
  taps.length = 0;
  Element.prototype.setPointerCapture ??= () => {};
  global.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  render(
    <>
      <button onClick={() => taps.push("Add to-do")}>Add to-do</button>
      <Toasts />
    </>,
  );
});

afterEach(() => {
  act(() => clearToasts());
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("toast pile", () => {
  it("shows only the newest toast's Undo while the pile is closed", () => {
    addThree();

    expect(reachableUndos()).toEqual(["Undo: Done"]);
  });

  it("undoes the front toast from the closed pile", async () => {
    addThree();

    await user.click(screen.getByRole("button", { name: "Undo: Done" }));

    expect(undone).toEqual(["Done"]);
    expect(shown()).toEqual(["Added to Inbox", "Moved to Garden"]);
  });

  it("opens on a tap away from Undo and shows every Undo", async () => {
    addThree();

    await user.click(screen.getByText("Buy tomato stakes"));

    expect(reachableUndos()).toEqual([
      "Undo: Added to Inbox",
      "Undo: Moved to Garden",
      "Undo: Done",
    ]);
  });

  it("keeps every toast while the list is open", async () => {
    addThree();
    await user.click(screen.getByText("Buy tomato stakes"));

    act(() => vi.advanceTimersByTime(60000));

    expect(shown()).toEqual(["Added to Inbox", "Moved to Garden", "Done"]);
  });

  it("lets each toast leave on its remaining time after the list closes", async () => {
    addThree();
    act(() => vi.advanceTimersByTime(3000));
    await user.click(screen.getByText("Buy tomato stakes"));
    act(() => vi.advanceTimersByTime(60000));

    await user.keyboard("{Escape}");
    act(() => vi.advanceTimersByTime(1900));
    expect(shown()).toHaveLength(3);
    act(() => vi.advanceTimersByTime(400));

    expect(shown()).toEqual([]);
  });

  it("closes on a tap outside and does not press the control under it", async () => {
    addThree();
    await user.click(screen.getByText("Buy tomato stakes"));

    await user.click(screen.getByRole("button", { name: "Add to-do" }));

    expect(reachableUndos()).toEqual(["Undo: Done"]);
    expect(taps).toEqual([]);
  });

  it("closes on a swipe down", async () => {
    addThree();
    await user.click(screen.getByText("Buy tomato stakes"));

    swipe({ x: 100, y: 100 }, { x: 110, y: 180 });

    expect(reachableUndos()).toEqual(["Undo: Done"]);
  });

  it("stays open on a mostly sideways drag", async () => {
    addThree();
    await user.click(screen.getByText("Buy tomato stakes"));

    swipe({ x: 100, y: 100 }, { x: 100, y: 130 });
    swipe({ x: 100, y: 100 }, { x: 20, y: 150 });

    expect(reachableUndos()).toHaveLength(3);
  });

  it("dismisses one toast on a swipe right and leaves the pile closed", () => {
    addThree();

    swipe({ x: 10, y: 10 }, { x: 200, y: 10 });

    expect(shown()).toEqual(["Added to Inbox", "Moved to Garden"]);
    expect(reachableUndos()).toEqual(["Undo: Moved to Garden"]);
  });

  it("opens from the keyboard, focuses the front Undo, and Escape returns focus", async () => {
    addThree();
    const before = screen.getByRole("button", { name: "Add to-do" });
    before.focus();
    front().focus();

    await user.keyboard("{Enter}");
    expect(reachableUndos()).toHaveLength(3);
    expect(document.activeElement).toBe(screen.getByRole("button", { name: "Undo: Done" }));

    await user.keyboard("{Escape}");
    expect(reachableUndos()).toEqual(["Undo: Done"]);
    expect(document.activeElement).toBe(before);
    expect(shown()).toHaveLength(3);
  });

  it("returns focus to where it was after Undo on the front toast", async () => {
    addThree();
    const before = screen.getByRole("button", { name: "Add to-do" });
    before.focus();

    await user.click(screen.getByRole("button", { name: "Undo: Done" }));

    expect(document.activeElement).toBe(before);
  });
});
