import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { go } from "@/lib/platform/router.ts";
import { AddScreen } from "@/screens/add/add.tsx";
import { copy } from "@/content/index.ts";

beforeEach(() => go("/add"));

afterEach(cleanup);

describe("Add > Other", () => {
  it("the Goal row opens the goal builder", async () => {
    const user = userEvent.setup({ delay: null });
    render(<AddScreen />);
    await user.click(screen.getByRole("button", { name: new RegExp(copy.add.goal) }));
    expect(location.pathname).toBe("/build/goal");
  });

  it("the Resource row is there and picking a text file opens the resource screen", async () => {
    const user = userEvent.setup({ delay: null });
    const { container } = render(<AddScreen />);
    expect(screen.getByRole("button", { name: new RegExp(copy.add.resource) })).toBeTruthy();
    const input = container.querySelector<HTMLInputElement>('input[type="file"]');
    await user.upload(input as HTMLInputElement, new File(["Hello"], "plan.txt"));
    await vi.waitFor(() => expect(location.pathname).toBe("/resource"));
  });
});
