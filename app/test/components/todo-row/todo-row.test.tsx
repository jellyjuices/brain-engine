import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { Checkbox } from "@/components/checkbox/checkbox.tsx";
import { List } from "@/components/list/list.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { deleteAction, doNowAction } from "@/components/todo-row/todo-row-actions.tsx";
import { WhenChip } from "@/components/when-chip/when-chip.tsx";

afterEach(cleanup);

describe("TodoRow", () => {
  it("puts the surface on the row", () => {
    const { container, rerender } = render(<TodoRow title="Call Ana" />);
    expect((container.firstChild as HTMLElement).className).toMatch(/primary/);
    rerender(<TodoRow title="Call Ana" surface="secondary" />);
    expect((container.firstChild as HTMLElement).className).toMatch(/secondary/);
  });

  it("shows a link in brackets as a short link that opens the site", () => {
    const url = "https://www.figma.com/board/5lyH4GW?node-id=254-865";
    render(<TodoRow title={`Sort the board in Figma (${url})`} onOpen={vi.fn()} />);
    const link = screen.getByRole("link", { name: "figma.com/board/…" });
    expect([link.getAttribute("href"), link.parentElement?.textContent]).toEqual([
      url,
      "Sort the board in Figma figma.com/board/…",
    ]);
  });

  it("offers Do now and Delete in the trays and runs them", async () => {
    const onNow = vi.fn();
    const onDelete = vi.fn();
    render(<TodoRow title="Call Ana" actions={[doNowAction(onNow), deleteAction(onDelete)]} />);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Do now" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect([onNow.mock.calls.length, onDelete.mock.calls.length]).toEqual([1, 1]);
  });

  it("reads On hold without an at sign", () => {
    render(<WhenChip label="On hold" status="waiting" />);
    expect(screen.getByText("On hold").textContent).toBe("On hold");
  });

  it("draws no tray without actions", () => {
    render(<TodoRow title="Call Ana" />);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("draws what it is given on the left", async () => {
    const onChange = vi.fn();
    render(
      <TodoRow title="Call Ana" start={<Checkbox label="Call Ana" onCheckedChange={onChange} />} />,
    );
    await userEvent
      .setup({ delay: null })
      .click(screen.getByRole("checkbox", { name: "Call Ana" }));
    expect(onChange).toHaveBeenCalledWith(true);
  });

  it("sits in a list as one list item", () => {
    render(
      <List>
        <TodoRow title="One" />
        <TodoRow title="Two" />
      </List>,
    );
    expect(screen.getAllByRole("listitem")).toHaveLength(2);
    expect(screen.getByRole("list").tagName).toBe("UL");
  });
});
