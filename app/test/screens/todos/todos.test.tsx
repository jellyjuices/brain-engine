import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { TodosScreen } from "@/screens/todos/todos.tsx";
import { copy } from "@/content/index.ts";
import { TodoListRow } from "@/screens/todos/todo-list-row.tsx";
import { loopsIn } from "@shared/todos/index.ts";
import { todoRef } from "@/lib/notes/todos.ts";
import { fixture, note, NOW, unlockTestVault } from "../../helpers.ts";

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function draw() {
  render(
    <>
      <TodosScreen />
      <Toasts />
    </>,
  );
}

describe("To-dos screen", () => {
  it("opens on Today with the dated to-dos, and on a phone links to Settings", async () => {
    vi.stubGlobal("matchMedia", (query: string) => ({
      matches: false,
      media: query,
      addEventListener: () => undefined,
      removeEventListener: () => undefined,
    }));
    draw();
    const late = await screen.findByRole("region", { name: copy.today.overdue });
    expect(within(late).getByRole("button", { name: "Follow up on the report" })).toBeVisible();
    expect(screen.getByRole("link", { name: copy.nav.settings })).toHaveAttribute(
      "href",
      "/settings",
    );
  });

  it("a tap on a view tab shows that view", async () => {
    const user = userEvent.setup({ delay: null });
    draw();
    await user.click(await screen.findByRole("tab", { name: copy.todos.viewOnHold }));
    expect(
      await screen.findByRole("button", { name: "Hear back about the quote" }),
    ).toBeInTheDocument();
  });

  it("a ticked to-do leaves the list, and the toast offers Follow-up and Undo", async () => {
    const user = userEvent.setup({ delay: null });
    draw();
    await user.click(await screen.findByRole("checkbox", { name: "Make a sample plan" }));
    await screen.findByText(copy.todos.doneOn("Fitness"));
    expect(
      within(screen.getByRole("region", { name: /Notifications/ }))
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toEqual([copy.todos.followUp, copy.common.undo]);
    await vi.waitFor(() =>
      expect(screen.queryByRole("checkbox", { name: "Make a sample plan" })).toBeNull(),
    );
  });
});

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
