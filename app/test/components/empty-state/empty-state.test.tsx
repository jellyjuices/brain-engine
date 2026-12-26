import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";

afterEach(cleanup);

describe("EmptyState", () => {
  it("an error with steps reads them in order inside the alert, with the drawing", () => {
    render(
      <EmptyState
        kind="error"
        title="Your notes did not load"
        body="Your notes are safe on your home server."
        steps={["Check that your home server is on.", "Load your notes again."]}
        illustration={<svg role="img" aria-label="A home server with no power" />}
      />,
    );
    const alert = within(screen.getByRole("alert"));
    expect(alert.getAllByRole("listitem").map((step) => step.textContent)).toEqual([
      "Check that your home server is on.",
      "Load your notes again.",
    ]);
    expect(alert.getByRole("img", { name: "A home server with no power" })).toBeInTheDocument();
  });

  it("a small error draws no drawing and keeps Try again", () => {
    render(<EmptyState size="sm" kind="error" onRetry={() => undefined} />);
    expect(screen.getByRole("button", { name: copy.common.tryAgain })).toBeInTheDocument();
    expect(document.querySelector("svg[viewBox='0 0 360 244']")).toBeNull();
  });

  it("a state with no steps and no drawing shows neither", () => {
    render(<EmptyState title="No notes in this folder yet" />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("img", { hidden: true })).toBeNull();
  });
});
