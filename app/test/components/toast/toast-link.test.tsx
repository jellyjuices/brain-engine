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

describe("toast link", () => {
  it("does not open the route when Undo is tapped", async () => {
    addToast("Moved", "Buy tomato stakes", "/note/garden");

    await user.click(screen.getByRole("button", { name: "Undo: Moved" }));

    expect(undone).toEqual(["Moved"]);
    expect(go).not.toHaveBeenCalled();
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
