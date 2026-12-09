import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { resetPullJobs } from "@/lib/sync/pull-jobs.ts";
import { NoteOutsideLinks } from "@/screens/note/note-outside-links.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import {
  FIGMA_LINE,
  PLAIN_LINE,
  SLACK_LINE,
  figmaRead,
  jobsServer,
  retried,
  slackNoKey,
} from "../../components/outside/outside-fake.ts";

const BODY = `# To-dos\n\n- [ ] ${FIGMA_LINE}\n- [ ] ${SLACK_LINE}\n\n# Notes\n\n- ${PLAIN_LINE}\n`;

function page(body: string, type = "Project") {
  return note("projects/checkout-redesign.md", body, { type, title: "Checkout redesign" });
}

beforeAll(unlockTestVault);

beforeEach(resetPullJobs);

afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("the Outside links group on a subject page", () => {
  it("lists each outside link with its tool and read state, and skips a plain web link", async () => {
    jobsServer([figmaRead, slackNoKey], retried);
    render(<NoteOutsideLinks note={page(BODY)} />);
    await screen.findByText("Figma · Dec 2");
    const rows = within(screen.getByRole("list")).getAllByRole("button");
    expect(rows.map((r) => r.textContent)).toEqual([
      "Figma: Checkout flowFigma · Dec 2",
      "#checkout-teamSlack · Needs a key",
    ]);
  });

  it("a tap on a row opens the link sheet with Open and Refresh", async () => {
    jobsServer([figmaRead, slackNoKey], retried);
    render(<NoteOutsideLinks note={page(BODY)} />);
    const user = userEvent.setup({ delay: null });
    await user.click(await screen.findByRole("button", { name: /Figma · Dec 2/ }));
    const dialog = await screen.findByRole("dialog");
    expect(
      within(dialog)
        .getAllByRole("button")
        .map((b) => b.textContent),
    ).toContain("Refresh · Dec 2");
  });

  it.each([
    ["a subject with only a plain web link", page(`# Notes\n\n- ${PLAIN_LINE}\n`)],
    ["a journal page, which is not a subject", page(BODY, "Journal")],
  ])("%s shows no group", (_, shown) => {
    jobsServer([], retried);
    render(<NoteOutsideLinks note={shown} />);
    expect(screen.queryByText(copy.outside.links)).toBeNull();
  });
});
