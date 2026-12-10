import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";

const words = copy.settings.lockAfterOptions;

beforeEach(() => localStorage.clear());
afterEach(() => {
  cleanup();
  document.body.removeAttribute("style");
});

describe("Lock after row in Settings", () => {
  it("shows 5 minutes for a device that never changed it", () => {
    render(<LockAfterRow />);

    expect(screen.getByText(words["5m"])).toBeInTheDocument();
  });

  it("opens a sheet with the current choice marked", async () => {
    const user = userEvent.setup({ delay: null });
    render(<LockAfterRow />);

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
