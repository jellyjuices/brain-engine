import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { TodoRow } from "@/components/todo-row/todo-row.tsx";
import { deleteAction, doNowAction } from "@/components/todo-row/todo-row-actions.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";

afterEach(cleanup);

describe("TodoRow", () => {
  it("shows a link in brackets as a short link that opens the site", () => {
    const url = "https://www.figma.com/board/5lyH4GW?node-id=254-865";
    render(<TodoRow title={`Sort the board in Figma (${url})`} onOpen={vi.fn()} />);
    const link = screen.getByRole("link", { name: "figma.com/board/…" });
    expect([link.getAttribute("href"), link.parentElement?.textContent]).toEqual([
      url,
      "Sort the board in Figma figma.com/board/…",
    ]);
  });

  it.each([
    { priority: "high" as const, tag: "Health", meta: "HighHealth" },
    { priority: "low" as const, tag: undefined, meta: "Low" },
  ])("shows $priority first on the meta line", ({ priority, tag, meta }) => {
    render(<TodoRow title="Call Ana" priority={priority} tag={tag} />);
    expect(screen.getByText(/^(High|Low)$/).closest("div")?.textContent).toBe(meta);
  });

  it("shows the goal of a to-do with the life areas of the goal", () => {
    const belt = makeTodo({
      text: "Buy a lifting belt",
      path: "goals/get-jacked.md",
      subject: "Get jacked",
    });
    render(
      <TodoRefRow
        todo={belt}
        showSubject={false}
        goal="Get jacked"
        goalAreas={["fitness", "health", "family", "home"]}
      />,
    );
    expect(screen.getByText("Get jacked")).toHaveTextContent("+1");
  });

  it("offers Today and Delete in the trays and runs them", async () => {
    const onNow = vi.fn();
    const onDelete = vi.fn();
    render(<TodoRow title="Call Ana" actions={[doNowAction(onNow), deleteAction(onDelete)]} />);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Today" }));
    await user.click(screen.getByRole("button", { name: "Delete" }));
    expect([onNow.mock.calls.length, onDelete.mock.calls.length]).toEqual([1, 1]);
  });
});
