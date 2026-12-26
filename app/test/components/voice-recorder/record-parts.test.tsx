import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { stillWave } from "@/components/voice-recorder/levels.ts";
import { RecordArea } from "@/components/voice-recorder/record-area.tsx";

afterEach(cleanup);

const wave = stillWave(0.5, 5);

describe("RecordArea", () => {
  it.each([
    ["recording", "1:34"],
    ["paused", "1:34 · Paused"],
    ["working", "Making text…"],
  ] as const)("while %s shows %s", (step, shown) => {
    render(<RecordArea step={step} seconds={94} wave={wave} />);
    expect(screen.getByRole("status").textContent).toBe(shown);
  });
});

describe("live words", () => {
  it("show below the wave", () => {
    render(
      <RecordArea
        step="recording"
        seconds={3}
        wave={wave}
        words={[
          { id: 0, text: "Call" },
          { id: 1, text: "Mika" },
        ]}
      />,
    );
    expect(screen.getByText("Call").parentElement?.textContent).toBe("CallMika");
  });
});
