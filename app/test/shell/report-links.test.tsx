import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { startRouter } from "@/lib/platform/router.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { ShellFrame } from "@/shell/shell-frame/shell-frame.tsx";
import { fixture, unlockTestVault } from "../helpers.ts";
import { reply, resetShell } from "./shell-setup.tsx";

const WORDS: Record<string, string> = {
  "/api/reports/today": "Two to-dos are due.",
  "/api/reports/weekly": "Three notes wait in Inbox.",
};

const REPORTS = [
  { row: copy.report.today, path: "/report/today", words: WORDS["/api/reports/today"]! },
  { row: copy.report.weekly, path: "/report/weekly", words: WORDS["/api/reports/weekly"]! },
];

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      const markdown = WORDS[url];
      return markdown ? reply(200, { markdown }) : reply(404, { error: "Not here" });
    }),
  );
  await clearStore();
  await putNotes(fixture());
});

afterEach(() => {
  cleanup();
  resetShell();
});

function openApp(path: string) {
  history.replaceState(null, "", path);
  startRouter();
  render(
    <ShellFrame>
      <ScreenHost />
    </ShellFrame>,
  );
}

describe("the reports on the Brain tab", () => {
  it.each(REPORTS)("a tap on $row opens that report", async ({ row, words }) => {
    const user = userEvent.setup({ delay: null });
    openApp("/brain");
    await user.click(await screen.findByRole("link", { name: new RegExp(`^${row}`) }));
    expect(await screen.findByText(words)).toBeVisible();
  });

  it.each(REPORTS)("a link to $path opens that report", async ({ path, words }) => {
    openApp(path);
    expect(await screen.findByText(words)).toBeVisible();
  });

  it("Back from a report goes to the Brain tab", async () => {
    const user = userEvent.setup({ delay: null });
    openApp("/brain");
    await user.click(
      await screen.findByRole("link", { name: new RegExp(`^${copy.report.weekly}`) }),
    );
    await user.click(await screen.findByRole("button", { name: copy.common.back }));
    expect(await screen.findByRole("heading", { name: copy.nav.brain })).toBeVisible();
    expect(location.pathname).toBe("/brain");
  });

  it("a report marks Brain as the current place", () => {
    openApp("/report/today");
    const nav = screen.getByRole("navigation", { name: copy.nav.main });
    expect(within(nav).getByRole("link", { current: "page" })).toHaveAccessibleName(copy.nav.brain);
  });
});
