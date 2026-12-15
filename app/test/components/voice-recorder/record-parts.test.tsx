import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { stillWave } from "@/components/voice-recorder/levels.ts";
import { RecordArea } from "@/components/voice-recorder/record-area.tsx";
import { RecordTools } from "@/components/voice-recorder/record-tools.tsx";

afterEach(cleanup);

const wave = stillWave(0.5, 5);

describe("RecordArea", () => {
  it.each([
    ["recording", "1:34"],
    ["paused", "1:34 · Paused"],
    ["working", "Making text"],
  ] as const)("while %s shows %s", (step, shown) => {
    render(<RecordArea step={step} seconds={94} wave={wave} />);
    expect(screen.getByRole("status").textContent).toBe(shown);
  });
});

describe("RecordTools", () => {
  it("calls onPause when Pause is tapped", async () => {
    const user = userEvent.setup();
    const onPause = vi.fn();
    render(<RecordTools paused={false} onPause={onPause} />);
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect(onPause).toHaveBeenCalledOnce();
  });

  it("says Continue when paused and has no Done button", () => {
    render(<RecordTools paused onPause={vi.fn()} />);
    expect(screen.getAllByRole("button").map((button) => button.textContent)).toEqual(["Continue"]);
  });
});
