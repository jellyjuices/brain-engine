import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";

function careSwitch() {
  return screen.getByRole("switch", { name: copy.settings.care });
}

beforeEach(() => localStorage.clear());
afterEach(cleanup);

describe("9-8-8 help row in Settings", () => {
  it("is on for a device that never changed it", () => {
    render(<CareRow />);

    expect(careSwitch()).toHaveAttribute("aria-checked", "true");
  });

  it("stays off the next time Settings opens after a tap turns it off", async () => {
    const user = userEvent.setup({ delay: null });
    render(<CareRow />);
    await user.click(careSwitch());
    cleanup();

    render(<CareRow />);

    expect(careSwitch()).toHaveAttribute("aria-checked", "false");
  });

  it("turns back on with a second tap", async () => {
    const user = userEvent.setup({ delay: null });
    render(<CareRow />);
    await user.click(careSwitch());

    await user.click(careSwitch());

    expect(careSwitch()).toHaveAttribute("aria-checked", "true");
  });
});
