import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";

afterEach(cleanup);

describe("WizardStep", () => {
  it("names and disables its next button while a step runs", () => {
    render(
      <WizardStep
        title="Link a device"
        step={0}
        count={6}
        stepLabel="Step 1 of 6"
        question="Link a device?"
        backLabel="Back"
        nextLabel="Connect to Cloudflare"
        nextBrand="cloudflare"
        nextBusy
        nextBusyLabel="Waiting for the Cloudflare sign-in"
        onNext={() => {}}
      />,
    );
    const next = screen.getByRole("button", { name: "Waiting for the Cloudflare sign-in" });
    expect(next).toBeDisabled();
  });

  it("leaves the page title to the page around it when nested, and has no next with nothing to do", () => {
    render(
      <WizardStep
        nested
        title="Link an agent"
        step={0}
        count={1}
        stepLabel=""
        question="Choose who processes your brain"
        backLabel="Back"
        nextLabel="Next"
        skipLabel="Skip"
        onClose={() => {}}
        onSkip={() => {}}
      />,
    );
    const headings = screen.getAllByRole("heading").map((heading) => heading.textContent);
    const buttons = screen.getAllByRole("button").map((button) => button.textContent);
    expect(headings).toEqual(["Choose who processes your brain"]);
    expect(buttons).toEqual(["", "Skip"]);
    expect(screen.getByRole("button", { name: "Back" })).toBeVisible();
  });
});
