import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it } from "vitest";
import { TodoListRow } from "@/screens/todos/todo-list-row.tsx";
import { loopsIn } from "@shared/todos/index.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import { note, NOW } from "../../helpers.ts";

afterEach(cleanup);

const line = "2026-11-23 Book a follow up with Robin @Acme";

function typedTodo() {
  const sample = note("areas/fitness.md", `# To-dos\n\n- [ ] ${line}\n`, { title: "Fitness" });
  const loop = loopsIn(sample)[0]!;
  return { ...loop, ref: todoRef(loop.path, loop.text) };
}

describe("To-do row with a date and a name typed in the text", () => {
  it("shows the title without them and shows them as chips", () => {
    const todo = typedTodo();
    render(<TodoListRow todo={todo} now={NOW} showSubject={false} />);
    expect(screen.getByRole("button", { name: "Book a follow up with Robin" })).toBeVisible();
    expect(screen.getByText(/23/)).toBeVisible();
    expect(screen.getByText("Acme")).toBeVisible();
    expect(todo.text).toBe(line);
  });
});
