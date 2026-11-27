import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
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
import { typeInto } from "../../live-box.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { SAMPLE_GOAL } from "../goals/goal-fixture.ts";

const UNDO_ID = "7b2d4e90";

function answer(url: string) {
  if (url === "/api/goal-fields") return reply(200, { changed: [], undo_id: UNDO_ID });
  if (url === "/api/undo") return reply(200, { line: "Undone" });
  if (url.startsWith("/api/goals/")) return reply(200, SAMPLE_GOAL);
  return reply(200, { now: "2026-11-05T09:00:00.000Z", notes: [] });
}

const server = vi.fn((url: string, _init?: RequestInit) => Promise.resolve(answer(url)));

beforeAll(unlockTestVault);

beforeEach(async () => {
  server.mockReset();
  server.mockImplementation((url: string) => Promise.resolve(answer(url)));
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

async function openRow(user: ReturnType<typeof userEvent.setup>, label: string) {
  render(<GoalScreen />);
  await user.click(await screen.findByRole("button", { name: new RegExp(`^${label}`) }));
}

describe("goal page fields", () => {
  it("changing Why sends the new words, names the goal in the toast and offers Undo", async () => {
    const user = userEvent.setup();
    await openRow(user, copy.goals.why);
    const box = await screen.findByRole("textbox", { name: copy.goals.why });
    await user.clear(box);
    await user.type(box, "Stay strong for the long hikes.");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    const [shown] = toastSnapshot();
    expect([sent("/api/goal-fields"), shown?.message, shown?.actions.map((a) => a.label)]).toEqual([
      [
        {
          path: "goals/sample-goal.md",
          base: SAMPLE_GOAL.hash,
          why: "Stay strong for the long hikes.",
        },
      ],
      copy.goals.fields.saved(copy.goals.why, "Sample goal"),
      [copy.common.undo],
    ]);
  });

  it("Undo in the toast sends the undo for that change", async () => {
    const user = userEvent.setup();
    await openRow(user, copy.goals.about);
    await user.type(await screen.findByRole("textbox", { name: copy.goals.about }), " Often.");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    toastSnapshot()[0]?.actions[0]?.onClick();
    await vi.waitFor(() => expect(sent("/api/undo")).toEqual([{ id: UNDO_ID }]));
  });

  it("the status menu sends the status that was tapped", async () => {
    const user = userEvent.setup();
    await openRow(user, copy.goals.fields.status);
    await user.click(await screen.findByRole("button", { name: "Later" }));
    await vi.waitFor(() =>
      expect(sent("/api/goal-fields")).toEqual([
        { path: "goals/sample-goal.md", base: SAMPLE_GOAL.hash, status: "later" },
      ]),
    );
  });

  it("the name cannot be saved empty", async () => {
    const user = userEvent.setup();
    await openRow(user, copy.goals.fields.name);
    await user.clear(await screen.findByRole("textbox", { name: copy.goals.fields.name }));
    expect(screen.getByRole("button", { name: copy.common.save })).toBeDisabled();
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.leave }));
  });

  it("closing a field sheet with typed words asks first, and Keep editing brings the words back", async () => {
    const user = userEvent.setup();
    await openRow(user, copy.goals.why);
    await user.type(await screen.findByRole("textbox", { name: copy.goals.why }), " Always.");
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.keepEditing }));
    const box = await screen.findByRole("textbox", { name: copy.goals.why });
    expect(box).toHaveValue("Feel strong on hikes. Always.");
    await user.keyboard("{Escape}");
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.leave }));
    expect(sent("/api/goal-fields")).toEqual([]);
  });

  it("saving the same words sends nothing and shows no toast", async () => {
    const user = userEvent.setup();
    await openRow(user, copy.goals.why);
    await screen.findByRole("textbox", { name: copy.goals.why });
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() =>
      expect(screen.queryByRole("textbox", { name: copy.goals.why })).toBeNull(),
    );
    expect([sent("/api/goal-fields"), toastSnapshot()]).toEqual([[], []]);
  });

  it("a goal changed elsewhere is refused with the home server's words and no Undo", async () => {
    server.mockImplementation((url: string) =>
      url === "/api/goal-fields"
        ? Promise.resolve(reply(409, { error: "This goal changed since you read it." }))
        : Promise.resolve(answer(url)),
    );
    const user = userEvent.setup();
    await openRow(user, copy.goals.fields.status);
    await user.click(await screen.findByRole("button", { name: "Later" }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    const [shown] = toastSnapshot();
    expect([shown?.message, shown?.actions.length]).toEqual([
      "This goal changed since you read it.",
      0,
    ]);
  });

  it("when offline the change waits in the queue and the toast still offers Undo", async () => {
    server.mockImplementation((url: string) =>
      url === "/api/goal-fields"
        ? Promise.reject(new TypeError("offline"))
        : Promise.resolve(answer(url)),
    );
    const user = userEvent.setup();
    await openRow(user, copy.goals.fields.when);
    await user.type(
      await screen.findByRole("textbox", { name: copy.goals.fields.when }),
      "next year",
    );
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    expect([
      (await list()).map((i) => i.kind),
      toastSnapshot()[0]?.actions.map((a) => a.label),
    ]).toEqual([["goal-fields"], [copy.common.undo]]);
  });
});

describe("goal page details", () => {
  it("Add details opens the editor and Save sends the typed text", async () => {
    server.mockImplementation((url: string) =>
      url.startsWith("/api/goals/")
        ? Promise.resolve(reply(200, { ...SAMPLE_GOAL, notes: "" }))
        : Promise.resolve(answer(url)),
    );
    const user = userEvent.setup();
    render(<GoalScreen />);
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.addDetails }));
    typeInto(
      await screen.findByRole("textbox", { name: copy.goals.fields.details }),
      "Walk on Sundays",
    );
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() =>
      expect(sent("/api/goal-fields")).toEqual([
        { path: "goals/sample-goal.md", base: SAMPLE_GOAL.hash, notes: "Walk on Sundays" },
      ]),
    );
  });

  it("Cancel after typing asks before it leaves, and Keep editing stays", async () => {
    const user = userEvent.setup();
    render(<GoalScreen />);
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.editDetails }));
    typeInto(
      await screen.findByRole("textbox", { name: copy.goals.fields.details }),
      "Something new",
    );
    await user.click(screen.getByRole("button", { name: copy.common.cancel }));
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.keepEditing }));
    expect(screen.getByRole("textbox", { name: copy.goals.fields.details })).toBeInTheDocument();
  });

  it("Cancel with no change closes the editor", async () => {
    const user = userEvent.setup();
    render(<GoalScreen />);
    await user.click(await screen.findByRole("button", { name: copy.goals.fields.editDetails }));
    await user.click(await screen.findByRole("button", { name: copy.common.cancel }));
    expect(screen.queryByRole("textbox", { name: copy.goals.fields.details })).toBeNull();
  });
});
