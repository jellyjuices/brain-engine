import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";

const go = vi.fn();
vi.mock("@/lib/platform/router.ts", () => ({ go: (url: string) => go(url) }));

const undone: string[] = [];
let user: ReturnType<typeof userEvent.setup>;

function addToast(message: string, detail: string, href?: string) {
  act(() => {
    toast(message, {
      detail,
      href,
      action: { label: "Undo", onClick: () => undone.push(message) },
    });
  });
}

function itemOf(detail: string) {
  return screen.getByText(detail).closest("li") as HTMLElement;
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubGlobal("jest", { advanceTimersByTime: vi.advanceTimersByTime });
  user = userEvent.setup({ advanceTimers: (ms) => vi.advanceTimersByTime(ms) });
  undone.length = 0;
  go.mockClear();
  Element.prototype.setPointerCapture ??= () => {};
  global.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  render(<Toasts />);
});

afterEach(() => {
  act(() => clearToasts());
  cleanup();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function reachableLinks() {
  return screen
    .queryAllByRole("link")
    .filter((link) => !link.closest("[inert]"))
    .map((link) => link.getAttribute("href"));
}

describe("toast pile order", () => {
  it("puts the newest toast on top and keeps the ones behind solid", () => {
    addToast("Added", "First note");
    addToast("Moved", "Second note");
    addToast("Done", "Third note");

    expect(itemOf("Third note").style.getPropertyValue("--depth")).toBe("0");
    expect(itemOf("Second note").style.getPropertyValue("--depth")).toBe("1");
    expect(itemOf("First note").style.getPropertyValue("--depth")).toBe("2");
    for (const detail of ["First note", "Second note", "Third note"]) {
      const opacity = itemOf(detail).style.opacity;
      expect(opacity === "" || Number(opacity) === 1).toBe(true);
    }
  });
});

describe("toast link", () => {
  it("opens the route when the text is tapped", async () => {
    addToast("Moved", "Buy tomato stakes", "/note/garden");

    await user.click(screen.getByRole("link", { name: "Open Buy tomato stakes: Moved" }));

    expect(go).toHaveBeenCalledWith("/note/garden");
  });

  it("does not open the route when Undo is tapped", async () => {
    addToast("Moved", "Buy tomato stakes", "/note/garden");

    await user.click(screen.getByRole("button", { name: "Undo: Moved" }));

    expect(undone).toEqual(["Moved"]);
    expect(go).not.toHaveBeenCalled();
  });

  it("has no link without an href", () => {
    addToast("Moved", "Buy tomato stakes");

    expect(screen.queryByRole("link")).toBeNull();
  });

  it("opens only from the front toast in a closed pile", async () => {
    addToast("Added", "First note", "/note/first");
    addToast("Moved", "Second note", "/note/second");

    expect(reachableLinks()).toEqual(["/note/second"]);
    await user.click(screen.getByRole("link", { name: /Second note/ }));

    expect(go).toHaveBeenCalledWith("/note/second");
  });

  it("closes the open pile when a link is tapped", async () => {
    addToast("Added", "First note", "/note/first");
    addToast("Moved", "Second note", "/note/second");
    await user.click(itemOf("Second note"));
    expect(reachableLinks()).toEqual(["/note/first", "/note/second"]);

    await user.click(screen.getByRole("link", { name: /First note/ }));

    expect(go).toHaveBeenCalledWith("/note/first");
    expect(reachableLinks()).toEqual(["/note/second"]);
  });
});
