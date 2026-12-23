import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Calendar as DayPicker } from "@/components/calendar/calendar.tsx";

afterEach(cleanup);

describe("Calendar", () => {
  it("turns past days off", () => {
    render(<DayPicker min="2026-11-05" today="2026-11-05" onPick={() => {}} />);
    expect(screen.getByRole("button", { name: /Wednesday, November 4, 2026/ })).toBeDisabled();
  });

  it("turns off the way back to a month before the first day", () => {
    render(<DayPicker min="2026-11-05" today="2026-11-05" onPick={() => {}} />);
    expect(screen.getByRole("button", { name: /previous month/i })).toBeDisabled();
  });

  it("hands back the day that was tapped", async () => {
    const user = userEvent.setup({ delay: null });
    const onPick = vi.fn();
    render(<DayPicker min="2026-11-05" today="2026-11-05" onPick={onPick} />);
    await user.click(screen.getByRole("button", { name: /Friday, November 20, 2026/ }));
    expect(onPick).toHaveBeenCalledWith("2026-11-20");
  });
});
