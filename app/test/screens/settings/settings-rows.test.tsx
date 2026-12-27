import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";

const words = copy.settings.lockAfterOptions;

beforeEach(() => localStorage.clear());

afterEach(() => {
  cleanup();
  document.body.removeAttribute("style");
});

function careSwitch() {
  return screen.getByRole("switch", { name: copy.settings.care });
}

describe("9-8-8 help row in Settings", () => {
  it("is on at first, stays off after Settings opens again, and turns back on", async () => {
    const user = userEvent.setup({ delay: null });
    render(<CareRow />);
    expect(careSwitch()).toHaveAttribute("aria-checked", "true");
    await user.click(careSwitch());
    cleanup();

    render(<CareRow />);
    expect(careSwitch()).toHaveAttribute("aria-checked", "false");
    await user.click(careSwitch());

    expect(careSwitch()).toHaveAttribute("aria-checked", "true");
  });
});

describe("Lock after row in Settings", () => {
  it("shows 5 minutes at first, and the sheet marks it as current", async () => {
    const user = userEvent.setup({ delay: null });
    render(<LockAfterRow />);
    expect(screen.getByText(words["5m"])).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: new RegExp(copy.settings.lockAfter) }));

    const marked = await screen.findByRole("button", {
      name: new RegExp(`${words["5m"]}.*${copy.common.current}`),
    });
    expect(marked).toBeInTheDocument();
    await user.keyboard("{Escape}");
  });

  it("a tap on 1 hour sets it, and it stays after Settings opens again", async () => {
    const user = userEvent.setup({ delay: null });
    render(<LockAfterRow />);
    await user.click(screen.getByRole("button", { name: new RegExp(copy.settings.lockAfter) }));

    await user.click(await screen.findByRole("button", { name: words["1h"] }));
    cleanup();
    render(<LockAfterRow />);

    expect(screen.getByText(words["1h"])).toBeInTheDocument();
  });
});
