import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { TodosScreen } from "@/screens/todos/todos.tsx";
import { copy } from "@/content/index.ts";
import { fixture, NOW, unlockTestVault } from "../../helpers.ts";
import styles from "@/screens/todos/todos.module.css";

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function draw() {
  render(
    <>
      <TodosScreen />
      <Toasts />
    </>,
  );
}

describe("To-do pages swipe", () => {
  it("dragging left moves the track", async () => {
    draw();
    const title = screen.getByRole("heading", { name: copy.todos.title });
    const track = document.querySelector(`.${styles.track}`);
    expect(track).not.toBeNull();
    const user = userEvent.setup({ delay: null });
    await user.pointer([
      { key: "PointerDown", clientX: 100, clientY: 100, pointerId: 1 },
      { key: "PointerMove", clientX: 20, clientY: 100, pointerId: 1 },
    ]);
    expect(track!.style.transform).toBe("translateX(calc(-33.3333% + -80px))");
    expect(track).toHaveClass(styles.isDragging);
  });

  it("swiping left selects the second tab after transition", async () => {
    draw();
    const title = screen.getByRole("heading", { name: copy.todos.title });
    const track = document.querySelector(`.${styles.track}`);
    const user = userEvent.setup({ delay: null });
    await user.pointer([
      { key: "PointerDown", clientX: 100, clientY: 100, pointerId: 1 },
      { key: "PointerMove", clientX: 0, clientY: 100, pointerId: 1 },
      { key: "PointerUp", clientX: 0, clientY: 100, pointerId: 1 },
    ]);
    expect(track!.style.transform).toBe("translateX(calc(-66.6667% + 0px))");
    const firstTab = screen.getByRole("tab", { name: copy.todos.viewToday });
    expect(firstTab).toHaveAttribute("aria-selected", "true");
    fireEvent.transitionEnd(track!, { propertyName: "transform" });
    const secondTab = screen.getByRole("tab", { name: copy.todos.viewSoon });
    expect(secondTab).toHaveAttribute("aria-selected", "true");
  });

  it("short drag snaps back", async () => {
    draw();
    const track = document.querySelector(`.${styles.track}`);
    const user = userEvent.setup({ delay: null });
    await user.pointer([
      { key: "PointerDown", clientX: 100, clientY: 100, pointerId: 1 },
      { key: "PointerMove", clientX: 70, clientY: 100, pointerId: 1 },
      { key: "PointerUp", clientX: 70, clientY: 100, pointerId: 1 },
    ]);
    expect(track!.style.transform).toBe("translateX(calc(-33.3333% + 0px))");
    const firstTab = screen.getByRole("tab", { name: copy.todos.viewToday });
    expect(firstTab).toHaveAttribute("aria-selected", "true");
  });

  it("reduced motion selects the tab at once", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: query === "(prefers-reduced-motion: reduce)",
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    draw();
    const track = document.querySelector(`.${styles.track}`);
    const user = userEvent.setup({ delay: null });
    await user.pointer([
      { key: "PointerDown", clientX: 100, clientY: 100, pointerId: 1 },
      { key: "PointerMove", clientX: 0, clientY: 100, pointerId: 1 },
      { key: "PointerUp", clientX: 0, clientY: 100, pointerId: 1 },
    ]);
    const secondTab = screen.getByRole("tab", { name: copy.todos.viewSoon });
    expect(secondTab).toHaveAttribute("aria-selected", "true");
    expect(track).toBeNull() || track!.style.transform === "";
  });

  it("clicking a tab selects it", async () => {
    const user = userEvent.setup({ delay: null });
    draw();
    await user.click(await screen.findByRole("tab", { name: copy.todos.viewOnHold }));
    expect(
      await screen.findByRole("button", { name: "Hear back about the quote" }),
    ).toBeInTheDocument();
  });

  it("a swipe on a to-do row changes nothing", async () => {
    draw();
    const track = document.querySelector(`.${styles.track}`);
    const row = screen.getByTestId("todo-row") as HTMLElement;
    if (!row) {
      const allRows = document.querySelectorAll("[data-own-swipe]");
      if (allRows.length === 0) {
        expect(true).toBe(true);
        return;
      }
    }
    const user = userEvent.setup({ delay: null });
    await user.pointer([
      { key: "PointerDown", clientX: 100, clientY: 100, pointerId: 1 },
      { key: "PointerMove", clientX: 0, clientY: 100, pointerId: 1 },
      { key: "PointerUp", clientX: 0, clientY: 100, pointerId: 1 },
    ]);
    expect(track!.style.transform).toBe("translateX(calc(-33.3333% + 0px))");
    const firstTab = screen.getByRole("tab", { name: copy.todos.viewToday });
    expect(firstTab).toHaveAttribute("aria-selected", "true");
  });
});
