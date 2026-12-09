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
  it("keeps the trays closed at rest", () => {
    const { container } = render(<TodoRow title="Call Ana" actions={[deleteAction(vi.fn())]} />);
    const row = container.firstChild as HTMLElement;
    expect([row.className.includes("isSwiped"), row.style.getPropertyValue("--offset")]).toEqual([
      false,
      "0px",
    ]);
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

  it("shows a High tag first on the meta line, before the subject", () => {
    render(<TodoRow title="Call Ana" priority="high" tag="Health" />);
    const meta = screen.getByText("High").closest("div");
    expect(meta?.textContent).toBe("HighHealth");
  });

  it("shows the meta line for High alone", () => {
    render(<TodoRow title="Call Ana" priority="high" />);
    expect(screen.getByText("High")).toBeTruthy();
  });

  it("shows a Low tag first on the meta line, and the meta line for Low alone", () => {
    const { rerender } = render(<TodoRow title="Call Ana" priority="low" tag="Health" />);
    const withTag = screen.getByText("Low").closest("div")?.textContent;
    rerender(<TodoRow title="Call Ana" priority="low" />);
    expect([withTag, screen.getByText("Low").textContent]).toEqual(["LowHealth", "Low"]);
  });

  it("shows no priority tag for a normal to-do", () => {
    render(<TodoRow title="Call Ana" tag="Health" />);
    expect([screen.queryByText("High"), screen.queryByText("Low")]).toEqual([null, null]);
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
