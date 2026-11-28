import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { go } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalScreen } from "@/screens/goal/goal.tsx";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";

const UNDO_ID = "4f1c9a2e";

function answer(url: string, init?: RequestInit) {
  if (url === "/api/cross-off")
    return reply(200, { ...JSON.parse(String(init?.body)), line: "Done", undo_id: UNDO_ID });
  if (url.startsWith("/api/goals/")) return reply(200, SAMPLE_GOAL);
  return reply(200, { now: "2026-11-05T09:00:00.000Z", notes: [] });
}

const server = vi.fn((url: string, init?: RequestInit) => Promise.resolve(answer(url, init)));

beforeAll(unlockTestVault);

beforeEach(async () => {
  server.mockClear();
  vi.stubGlobal("fetch", server);
  await clearStore();
  await Promise.all((await list()).map((item) => remove(item.id)));
  registerWrites();
  go("/goal/goals/sample-goal.md");
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

function sent(path: string) {
  return server.mock.calls
    .filter(([url]) => url === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown);
}

describe("goal page actions", () => {
  it("ticking a target crosses it off on the home server and offers Undo in a toast that names the goal", async () => {
    const user = userEvent.setup({ delay: null });
    render(<GoalScreen />);
    const targets = await screen.findByRole("region", { name: copy.goals.targets });
    await user.click(within(targets).getByRole("checkbox", { name: "Second sample target" }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    const [shown] = toastSnapshot();
    expect([sent("/api/cross-off"), shown?.message, shown?.actions.map((a) => a.label)]).toEqual([
      [{ path: "goals/sample-goal.md", text: "Second sample target" }],
      copy.goals.targetDone("Second sample target", "Sample goal"),
      [copy.common.undo],
    ]);
  });

  it("Add to-do opens the add to-dos page for that goal", async () => {
    const user = userEvent.setup({ delay: null });
    render(<GoalScreen />);
    await user.click(await screen.findByRole("button", { name: copy.goals.addTodo }));
    expect(location.pathname).toBe("/goal-todos/goals/sample-goal.md");
  });

  it("ticking a to-do on the goal page marks it done on the home server", async () => {
    const user = userEvent.setup({ delay: null });
    render(<GoalScreen />);
    const todos = await screen.findByRole("region", { name: copy.goals.todos });
    await user.click(within(todos).getByRole("checkbox", { name: "Pack a sample bag" }));
    await vi.waitFor(() => expect(sent("/api/done")).toHaveLength(1));
    expect(sent("/api/done")).toEqual([{ ref: "goals/sample-goal.md::Pack a sample bag" }]);
  });
});
