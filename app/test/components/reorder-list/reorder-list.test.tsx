import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { ReorderList } from "@/components/reorder-list/reorder-list.tsx";
import { copy } from "@/content/index.ts";

afterEach(cleanup);

const goals = [
  { path: "goals/run-far.md", title: "Run far" },
  { path: "goals/sleep-well.md", title: "Sleep well" },
  { path: "goals/read-more.md", title: "Read more" },
];

function draw(onReorder = vi.fn()) {
  render(
    <ReorderList items={goals} keyOf={(g) => g.path} labelOf={(g) => g.title} onReorder={onReorder}>
      {(g) => <p>{g.title}</p>}
    </ReorderList>,
  );
  return onReorder;
}

function shown() {
  return screen.getAllByRole("paragraph").map((p) => p.textContent);
}

describe("ReorderList", () => {
  it("Arrow Down on a handle moves the item one place down and sends the new order", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    screen.getByRole("button", { name: copy.common.move("Run far") }).focus();
    await user.keyboard("{ArrowDown}");
    expect([shown(), onReorder.mock.calls]).toEqual([
      ["Sleep well", "Run far", "Read more"],
      [[["goals/sleep-well.md", "goals/run-far.md", "goals/read-more.md"]]],
    ]);
  });

  it("Arrow Up on the first item changes nothing", async () => {
    const user = userEvent.setup();
    const onReorder = draw();
    screen.getByRole("button", { name: copy.common.move("Run far") }).focus();
    await user.keyboard("{ArrowUp}");
    expect([shown(), onReorder.mock.calls]).toEqual([["Run far", "Sleep well", "Read more"], []]);
  });

  it("one item has no handle", () => {
    render(
      <ReorderList
        items={[goals[0]!]}
        keyOf={(g) => g.path}
        labelOf={(g) => g.title}
        onReorder={vi.fn()}
      >
        {(g) => <p>{g.title}</p>}
      </ReorderList>,
    );
    expect(screen.queryByRole("button")).toBeNull();
  });
});
