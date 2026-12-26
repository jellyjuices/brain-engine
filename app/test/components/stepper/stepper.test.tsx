import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { Stepper } from "@/components/stepper/stepper.tsx";
import { copy } from "@/content/index.ts";

afterEach(cleanup);

const cases = [
  { state: "waiting", word: copy.states.stepWaiting, current: null },
  { state: "busy", word: copy.states.stepBusy, current: "step" },
  { state: "done", word: copy.common.done, current: null },
  { state: "failed", word: copy.states.stepFailed, current: "step" },
  { state: "current", word: copy.states.stepCurrent, current: "step" },
  { state: "later", word: copy.states.stepLater, current: null },
] as const;

describe("Stepper", () => {
  it.each(cases)("says in words that a step is $state", ({ state, word, current }) => {
    render(<Stepper label="Put it online" steps={[{ title: "Send the app", state }]} />);
    const step = screen.getByRole("listitem");
    expect(step).toHaveTextContent(`Send the app. ${word}`);
    expect(step.getAttribute("aria-current")).toBe(current);
  });

  it("shows the detail under its own step", () => {
    render(
      <Stepper
        label="Put it online"
        steps={[
          { title: "Build the app", state: "done" },
          { title: "Send the app", state: "failed", detail: "Cloudflare did not accept the app." },
        ]}
      />,
    );
    const shown = screen.getAllByRole("listitem").map((step) => step.textContent);
    expect(shown).toEqual([
      "Build the app. Done",
      "Send the app. StoppedCloudflare did not accept the app.",
    ]);
  });
});
