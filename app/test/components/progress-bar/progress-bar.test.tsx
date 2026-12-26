import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { ProgressBar } from "@/components/progress-bar/progress-bar.tsx";

afterEach(cleanup);

const cases = [
  {
    name: "a step bar says a whole percent",
    words: undefined,
    countdown: false,
    now: "33",
    text: "33%",
  },
  {
    name: "a countdown says the time left",
    words: "2 minutes left",
    countdown: true,
    now: "33.3",
    text: "2 minutes left",
  },
];

describe("ProgressBar", () => {
  it.each(cases)("$name", ({ words, countdown, now, text }) => {
    render(
      <ProgressBar label="Code" done={200} total={600} valueText={words} countdown={countdown} />,
    );
    const bar = screen.getByRole("progressbar", { name: "Code" });
    expect(bar.getAttribute("aria-valuenow")?.slice(0, now.length)).toBe(now);
    expect(bar).toHaveAttribute("aria-valuetext", text);
  });
});
