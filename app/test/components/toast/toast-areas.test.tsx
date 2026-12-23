import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { clearToasts, toast } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";

function toneOf(detail: string) {
  const badge = screen.getByText(detail).closest("li")?.querySelector<HTMLElement>("[aria-hidden]");
  return badge?.style.getPropertyValue("--toast-tone");
}

beforeEach(() => {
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
});

describe("toast areas", () => {
  it("mixes the life area colours in the check shape", () => {
    act(() => toast("Done", { detail: "Squat", areas: ["fitness", "health"] }));

    expect(toneOf("Squat")).toContain("--area-fitness-fill");
    expect(toneOf("Squat")).toContain("--area-health-fill");
  });

  it("keeps the normal tone without areas", () => {
    act(() => toast("Done", { detail: "Buy milk" }));

    expect(toneOf("Buy milk")).toBe("");
  });
});
