import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { makeTodo } from "@/lib/notes/todos.ts";
import { resetPullJobs } from "@/lib/sync/pull-jobs.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  FIGMA_LINE,
  PLAIN_LINE,
  SLACK_LINE,
  figmaRead,
  jobsServer,
  retried,
  slackNoKey,
} from "./outside-fake.ts";

function row(text: string) {
  const todo = makeTodo({
    text,
    path: "projects/checkout-redesign.md",
    subject: "Checkout redesign",
  });
  return render(<TodoRefRow todo={todo} now="2026-12-09" />);
}

beforeAll(unlockTestVault);

beforeEach(resetPullJobs);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("a to-do line with an outside link", () => {
  it("a read Figma link shows From Figma in the link-back slot", async () => {
    jobsServer([figmaRead], retried);
    row(FIGMA_LINE);
    expect(await screen.findByText("From Figma")).toBeInTheDocument();
  });

  it("a Slack link the helper had no key for says it needs a Slack key", async () => {
    jobsServer([slackNoKey], retried);
    row(SLACK_LINE);
    expect(await screen.findByText(copy.outside.fromNoKey("Slack"))).toHaveTextContent(
      "From Slack · Needs a Slack key to read",
    );
  });

  it("a Figma link with no pull job yet still shows From Figma", async () => {
    jobsServer([], retried);
    row(FIGMA_LINE);
    expect(await screen.findByText("From Figma")).toBeInTheDocument();
  });

  it("a plain web link shows no From line and asks for no jobs", () => {
    const server = jobsServer([], retried);
    row(PLAIN_LINE);
    expect([screen.queryByText(/^From /), server.sent("/api/jobs")]).toEqual([null, []]);
  });

  it("an old to-do with no link keeps only its subject chip", () => {
    jobsServer([], retried);
    const { container } = row("Book the movers for Friday");
    expect(container.textContent).toBe("Do nowDeleteBook the movers for FridayCheckout redesign");
  });
});
