import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { GOALS, READ, RUN, SLEEP, handleOf, listOf, shown } from "./reorder-list-setup.tsx";

afterEach(cleanup);

function draw(onReorder = vi.fn()) {
  render(listOf(GOALS, onReorder));
  return onReorder;
}

describe("ReorderList", () => {
  it("Arrow Down on a handle moves the item one place down and sends the new order", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    handleOf(RUN).focus();
    await user.keyboard("{ArrowDown}");
    expect([shown(), onReorder.mock.calls]).toEqual([
      ["Sleep well", "Run far", "Read more"],
      [[[SLEEP.path, RUN.path, READ.path]]],
    ]);
  });

  it("Arrow Down keeps the focus on the handle of the moved item", async () => {
    const user = userEvent.setup();
    draw();
    handleOf(RUN).focus();
    await user.keyboard("{ArrowDown}");
    expect(handleOf(RUN)).toHaveFocus();
  });

  it("Arrow Up on the first item changes nothing", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    handleOf(RUN).focus();
    await user.keyboard("{ArrowUp}");
    expect([shown(), onReorder.mock.calls]).toEqual([["Run far", "Sleep well", "Read more"], []]);
  });

  it("shows the old order again when a saved move is taken back", async () => {
    const user = userEvent.setup();
    const { rerender } = render(listOf(GOALS));
    handleOf(RUN).focus();
    await user.keyboard("{ArrowDown}");
    rerender(listOf([SLEEP, RUN, READ]));
    rerender(listOf(GOALS));
    expect(shown()).toEqual(["Run far", "Sleep well", "Read more"]);
  });

  it("one item has no handle", () => {
    render(listOf([RUN]));
    expect(screen.queryByRole("button")).toBeNull();
  });
});
