import { describe, expect, it } from "vitest";
import { NO_STEPS, recordChange, recordStep, redoStep, undoStep } from "@/lib/notes/undo-steps.ts";

function step(text: string, caret = text.length) {
  return { rich: { text, styles: Array.from({ length: text.length }, () => 0) }, caret };
}

describe("undo steps", () => {
  it("joins letters typed one after another into one step", () => {
    let steps = recordStep(NO_STEPS, step("Call "), "Call m");
    steps = recordStep(steps, step("Call m"), "Call mo");
    steps = recordStep(steps, step("Call mo"), "Call mom");
    expect(steps.past.map((s) => s.rich.text)).toEqual(["Call "]);
  });

  it("starts a new step at a space", () => {
    let steps = recordStep(NO_STEPS, step("Call"), "Call ");
    steps = recordStep(steps, step("Call "), "Call m");
    expect(steps.past.map((s) => s.rich.text)).toEqual(["Call", "Call "]);
  });

  it("starts a new step for a paste", () => {
    let steps = recordStep(NO_STEPS, step("Call"), "Call m");
    steps = recordStep(steps, step("Call m"), "Call mom and dad");
    expect(steps.past.map((s) => s.rich.text)).toEqual(["Call", "Call m"]);
  });

  it("undo gives back the text and the caret before the step", () => {
    const steps = recordChange(NO_STEPS, step("Call mom", 4));
    const back = undoStep(steps, step("Call **mom**"));
    expect(back?.step).toEqual(step("Call mom", 4));
  });

  it("redo gives back what undo took away", () => {
    const steps = recordChange(NO_STEPS, step("Call mom"));
    const back = undoStep(steps, step("Call mom now"));
    const forward = redoStep(back!.steps, step("Call mom"));
    expect(forward?.step.rich.text).toBe("Call mom now");
  });

  it("a new edit clears what redo could give back", () => {
    const steps = recordChange(NO_STEPS, step("Call mom"));
    const back = undoStep(steps, step("Call mom now"));
    const edited = recordStep(back!.steps, step("Call mom"), "Call mom!!");
    expect(edited.future).toEqual([]);
  });

  it("undo with nothing to undo does nothing", () => {
    expect(undoStep(NO_STEPS, step("Call mom"))).toBeNull();
  });
});
