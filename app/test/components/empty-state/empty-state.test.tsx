import type { Icon, IconProps } from "@phosphor-icons/react";
import { cleanup, render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";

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

  it("a state with no steps and no drawing shows neither", () => {
    render(<EmptyState title="No notes in this folder yet" />);
    expect(screen.queryByRole("list")).toBeNull();
    expect(screen.queryByRole("img", { hidden: true })).toBeNull();
  });

  it("an icon shows above the title and stays silent for a screen reader", () => {
    function NoSignalIcon(props: IconProps) {
      return <svg role="img" {...props} />;
    }
    render(<EmptyState title="You are offline" icon={NoSignalIcon as Icon} />);
    const icon = screen.getByRole("img", { hidden: true });
    expect(icon).toHaveAttribute("aria-hidden", "true");
    expect(icon.compareDocumentPosition(screen.getByText("You are offline"))).toBe(
      Node.DOCUMENT_POSITION_FOLLOWING,
    );
  });
});
