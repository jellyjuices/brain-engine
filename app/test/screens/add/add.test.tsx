import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { closeAllLayers, whenSettled } from "@/lib/platform/back-stack.ts";
import { go, startRouter, stopRouter } from "@/lib/platform/router.ts";
import { AddScreen } from "@/screens/add/add.tsx";
import { copy } from "@/content/index.ts";

beforeEach(() => {
  startRouter();
  go("/add");
});

afterEach(async () => {
  closeAllLayers();
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  await new Promise<void>(whenSettled);
  stopRouter();
  cleanup();
});

describe("Add > Other", () => {
  it("the Goal row opens the Add a goal sheet", async () => {
    const user = userEvent.setup({ delay: null });
    render(<AddScreen />);
    await user.click(screen.getByRole("button", { name: new RegExp(copy.add.goal) }));
    expect(
      await screen.findByRole("dialog", { name: copy.goals.addSheet.title }),
    ).toBeInTheDocument();
    expect(location.pathname).toBe("/add");
  });

  it("the Resource row opens the resource page", async () => {
    const user = userEvent.setup({ delay: null });
    render(<AddScreen />);
    await user.click(screen.getByRole("button", { name: new RegExp(copy.add.resource) }));
    expect(location.pathname).toBe("/resource");
  });

  it("Back leaves the page", async () => {
    const user = userEvent.setup({ delay: null });
    render(<AddScreen />);
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    await waitFor(() => expect(location.pathname).not.toBe("/add"));
  });
});
