import "fake-indexeddb/auto";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { closeSheets } from "../../close-sheets.ts";
import { endScreenTest, unlockTestVault } from "../../helpers.ts";
import { reply, resetShell } from "../../shell/shell-setup.tsx";
import { openApp, pressBack, resizeTo, TWO_PARTS } from "../../shell/split/wide-shell.tsx";
import { SAMPLE_GOAL } from "./goal-fixture.ts";
import { DONE, SLEEP, SQUAT } from "./goals-setup.tsx";

function view({ path, title, areas }: typeof SQUAT) {
  return { ...SAMPLE_GOAL, path, title, areas };
}

function serve(goals: (typeof SQUAT)[], stopped: (typeof SQUAT)[] = []) {
  const lists = { goals, stopped };
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (url === "/api/goals") return reply(200, lists);
      const found = [...lists.goals, ...lists.stopped].find((goal) =>
        decodeURIComponent(url).endsWith(goal.path),
      );
      if (url.startsWith("/api/goals/") && found) return reply(200, view(found));
      if (url === "/api/goal") return reply(200, { undo_id: "1f2e3d4c" });
      throw new TypeError("offline");
    }),
  );
}

function row(name: string) {
  return screen.findByRole("link", { name: new RegExp(name, "u") });
}

function heading(name: string) {
  return screen.findByRole("heading", { level: 1, name });
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  await clearStore();
});

afterEach(async () => {
  await endScreenTest();
  await closeSheets();
  clearToasts();
  resetShell();
  resizeTo(64);
});

describe("Goals in two parts", () => {
  it("a pick opens the goal beside the list, and one back shows the page with no pick", async () => {
    const user = userEvent.setup({ delay: null });
    serve([SQUAT, SLEEP]);
    openApp(TWO_PARTS, "/goals");
    await user.click(await row(SQUAT.title));
    expect(await heading(SQUAT.title)).toBeVisible();
    await user.click(await row(SLEEP.title));
    expect(await heading(SLEEP.title)).toBeVisible();
    expect(await row(SLEEP.title)).toHaveAttribute("aria-current", "page");
    await pressBack();
    expect(location.pathname).toBe("/goals");
    expect(screen.queryByRole("region", { name: copy.goals.kicker })).toBeNull();
  });

  it("the stopped goals open beside the list", async () => {
    const user = userEvent.setup({ delay: null });
    serve([SQUAT], [DONE]);
    openApp(TWO_PARTS, "/goals");
    await user.click(await row(copy.goals.stopped));
    const part = within(await screen.findByRole("region", { name: copy.goals.kicker }));
    expect(await part.findByRole("link", { name: new RegExp(DONE.title, "u") })).toBeVisible();
    expect(await row(SQUAT.title)).toBeVisible();
  });

  it("an archived open goal gives its place to the next one", async () => {
    const user = userEvent.setup({ delay: null });
    serve([SQUAT, SLEEP]);
    openApp(TWO_PARTS, "/goals");
    await user.click(await row(SQUAT.title));
    await user.click(
      await screen.findByRole("button", { name: copy.goals.options.open(SQUAT.title) }),
    );
    await user.click(await screen.findByRole("button", { name: copy.goals.options.archive }));
    await waitFor(async () => expect(await heading(SLEEP.title)).toBeVisible());
  });

  it("with no goals the list fills the page", async () => {
    serve([]);
    openApp(TWO_PARTS, "/goals");
    expect(await screen.findByText(copy.goals.noGoalsTitle)).toBeVisible();
    expect(screen.queryByRole("region", { name: copy.goals.nextForEach })).toBeNull();
  });
});
