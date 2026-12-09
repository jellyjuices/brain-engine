import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { TodoSheet } from "@/components/todo-sheet/todo-sheet.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";
import { resetPullJobs } from "@/lib/sync/pull-jobs.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  FIGMA_LINE,
  FIGMA_URL,
  SLACK_LINE,
  figmaRead,
  jobsServer,
  retried,
  slackNoKey,
} from "./outside-fake.ts";

function menu(text: string, finish = vi.fn()) {
  const todo = makeTodo({
    text,
    path: "projects/checkout-redesign.md",
    subject: "Checkout redesign",
  });
  render(<TodoSheet todo={todo} start="menu" now="2026-12-09" finish={finish} />);
  return finish;
}

function toastWords() {
  return toastSnapshot().map((t) => t.message);
}

beforeAll(unlockTestVault);

beforeEach(() => {
  resetPullJobs();
  clearToasts();
});

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the to-do sheet for a line with an outside link", () => {
  it("a read Figma link offers Open in Figma and Refresh with the read date", async () => {
    jobsServer([figmaRead], retried);
    menu(FIGMA_LINE);
    await screen.findByRole("button", { name: "Refresh · Dec 2" });
    const titles = screen.getAllByRole("button").map((b) => b.textContent);
    expect(titles.slice(0, 3)).toEqual(["Done", "Open in Figma", "Refresh · Dec 2"]);
  });

  it("a Slack link with no key offers Open in Slack and no Refresh", async () => {
    jobsServer([slackNoKey], retried);
    menu(SLACK_LINE);
    await screen.findByRole("button", { name: "Open in Slack" });
    expect(screen.queryByRole("button", { name: /^Refresh/ })).toBeNull();
  });

  it("Open in Figma opens the link in a new tab and closes the sheet", async () => {
    jobsServer([figmaRead], retried);
    const open = vi.fn();
    vi.stubGlobal("open", open);
    const finish = menu(FIGMA_LINE);
    const user = userEvent.setup({ delay: null });
    await user.click(screen.getByRole("button", { name: "Open in Figma" }));
    expect([open.mock.calls[0]?.[0], finish.mock.calls[0]]).toEqual([FIGMA_URL, [null]]);
  });

  it("Refresh queues the pull job again by its id and says it is refreshing", async () => {
    const server = jobsServer([figmaRead], retried);
    menu(FIGMA_LINE);
    const user = userEvent.setup({ delay: null });
    await user.click(await screen.findByRole("button", { name: "Refresh · Dec 2" }));
    await waitFor(() => expect(toastWords()).toEqual(["Refreshing “Figma: Checkout flow”"]));
    expect(server.sent("/api/jobs/retry")).toEqual([{ id: figmaRead.id }]);
  });

  it("Refresh with the helper off shows the error and no refreshing toast", async () => {
    jobsServer([figmaRead], () =>
      Response.json({ error: "The home helper is off." }, { status: 409 }),
    );
    menu(FIGMA_LINE);
    const user = userEvent.setup({ delay: null });
    await user.click(await screen.findByRole("button", { name: "Refresh · Dec 2" }));
    await waitFor(() => expect(toastWords()).toEqual(["The home helper is off."]));
  });

  it("a to-do with no link has no Open row", () => {
    jobsServer([], retried);
    menu("Book the movers for Friday");
    expect(screen.queryByRole("button", { name: /^Open in/ })).toBeNull();
  });
});
