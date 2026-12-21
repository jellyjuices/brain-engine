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

  it("paused: Play and Continue, and Play says Pause while it plays", () => {
    const { rerender } = render(<RecordTools paused canPlay onPause={vi.fn()} onPlay={vi.fn()} />);
    const resting = screen.getAllByRole("button").map((button) => button.textContent);
    rerender(<RecordTools paused canPlay playing onPause={vi.fn()} onPlay={vi.fn()} />);
    const playing = screen.getAllByRole("button").map((button) => button.textContent);
    expect([resting, playing]).toEqual([
      ["Play", "Continue"],
      ["Pause", "Continue"],
    ]);
  });

  it("shows no Play while recording", () => {
    render(<RecordTools paused={false} canPlay onPause={vi.fn()} onPlay={vi.fn()} />);
    expect(screen.queryByRole("button", { name: "Play" })).toBeNull();
  });

  it("calls onPlay when Play is tapped", async () => {
    const user = userEvent.setup();
    const onPlay = vi.fn();
    render(<RecordTools paused canPlay onPause={vi.fn()} onPlay={onPlay} />);
    await user.click(screen.getByRole("button", { name: "Play" }));
    expect(onPlay).toHaveBeenCalledOnce();
  });
});
