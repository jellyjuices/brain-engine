import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";

const belt = makeTodo({
  text: "Buy a lifting belt",
  path: "goals/get-jacked.md",
  subject: "Get jacked",
});

afterEach(cleanup);

describe("TodoRefRow", () => {
  it("shows the goal with the life areas of the goal next to it", () => {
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
});
