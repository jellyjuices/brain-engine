import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { go } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { flush, list, remove } from "@/lib/sync/outbox.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { GoalScreen } from "@/screens/goal/goal.tsx";
import { copy } from "@/content/index.ts";
import { tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { BARE_GOAL, SAMPLE_GOAL } from "../goals/goal-fixture.ts";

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
  clearToasts();
  server.mockReset();
  server.mockImplementation((url: string) => Promise.resolve(answer(url)));
  vi.stubGlobal("fetch", server);
  await clearStore();
  await Promise.all((await list()).map((item) => remove(item.id)));
  registerWrites();
  go("/goal/goals/sample-goal.md");
});

afterEach(async () => {
  await flush();
  await syncNow();
  cleanup();
  clearToasts();
  document.body.style.pointerEvents = "";
  vi.unstubAllGlobals();
});

function sent(path: string) {
  return server.mock.calls
    .filter(([url]) => url === path)
    .map(([, init]) => JSON.parse(String(init?.body)) as unknown);
}

async function openSheet(user: ReturnType<typeof userEvent.setup>, name: string) {
  await user.click(await screen.findByRole("button", { name }));
  await waitFor(() => expect(screen.getByRole("dialog")).toHaveStyle({ pointerEvents: "auto" }));
}

async function openRow(user: ReturnType<typeof userEvent.setup>, label: string) {
  render(<GoalScreen />);
  await openSheet(user, copy.goals.fields.edit(label));
}

describe("goal page fields", () => {
  it("changing Why sends the new words, names the goal in the toast and offers Undo", async () => {
    const user = userEvent.setup({ delay: null });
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
    const user = userEvent.setup({ delay: null });
    await openRow(user, copy.goals.about);
    await user.type(await screen.findByRole("textbox", { name: copy.goals.about }), " Often.");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    toastSnapshot()[0]?.actions[0]?.onClick();
    await vi.waitFor(() => expect(sent("/api/undo")).toEqual([{ id: UNDO_ID }]));
  });

  async function typeTitle(user: ReturnType<typeof userEvent.setup>, keys: string) {
    render(<GoalScreen />);
    const title = await screen.findByRole("textbox", {
      name: copy.goals.fields.edit(copy.goals.fields.name),
    });
    await user.click(title);
    await user.keyboard("{Control>}a{/Control}{Backspace}");
    await user.keyboard(keys);
    return title;
  }

  it("the title edits in place and Enter sends the new name, with no sheet", async () => {
    const user = userEvent.setup({ delay: null });
    await typeTitle(user, "Hike the sample ridge{Enter}");
    await vi.waitFor(() =>
      expect([screen.queryByRole("dialog"), sent("/api/goal-fields")]).toEqual([
        null,
        [{ path: "goals/sample-goal.md", base: SAMPLE_GOAL.hash, title: "Hike the sample ridge" }],
      ]),
    );
  });

  it("a typed target with Enter is added to the goal and the field clears", async () => {
    const user = userEvent.setup({ delay: null });
    render(<GoalScreen />);
    const field = await screen.findByRole("textbox", { name: copy.goals.addTarget });
    await user.type(field, "Hike 20 km in one day{Enter}");
    await vi.waitFor(() =>
      expect([field, sent("/api/targets")]).toEqual([
        expect.objectContaining({ value: "" }),
        [{ path: "goals/sample-goal.md", texts: ["Hike 20 km in one day"] }],
      ]),
    );
  });

  it("an emptied title puts the old name back and sends nothing", async () => {
    const user = userEvent.setup({ delay: null });
    const title = await typeTitle(user, "{Enter}");
    expect([title.textContent, sent("/api/goal-fields")]).toEqual([SAMPLE_GOAL.title, []]);
  });

  it("closing a field sheet with typed words asks first, and Keep editing brings the words back", async () => {
    const user = userEvent.setup({ delay: null });
    await openRow(user, copy.goals.why);
    await user.type(await screen.findByRole("textbox", { name: copy.goals.why }), " Always.");
    await user.keyboard("{Escape}");
    await tapWhenReady(user, copy.goals.fields.keepEditing);
    const box = await screen.findByRole("textbox", { name: copy.goals.why });
    expect(box).toHaveValue("Feel strong on hikes. Always.");
    await user.keyboard("{Escape}");
    await tapWhenReady(user, copy.goals.fields.leave);
    expect(sent("/api/goal-fields")).toEqual([]);
  });

  it("saving the same words sends nothing and shows no toast", async () => {
    const user = userEvent.setup({ delay: null });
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
    const user = userEvent.setup({ delay: null });
    await openRow(user, copy.goals.why);
    await user.type(await screen.findByRole("textbox", { name: copy.goals.why }), " Often.");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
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
    const user = userEvent.setup({ delay: null });
    await openRow(user, copy.goals.about);
    await user.type(await screen.findByRole("textbox", { name: copy.goals.about }), " Often.");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
    const [shown] = toastSnapshot();
    expect([(await list()).map((item) => item.kind), shown?.actions.map((a) => a.label)]).toEqual([
      ["goal-fields"],
      [copy.common.undo],
    ]);
  });
});

describe("goal page with no about or why", () => {
  it("shows Add why, and Save sends the typed why", async () => {
    server.mockImplementation((url: string) =>
      Promise.resolve(url.startsWith("/api/goals/") ? reply(200, BARE_GOAL) : answer(url)),
    );
    const user = userEvent.setup({ delay: null });
    render(<GoalScreen />);
    await openSheet(user, copy.goals.fields.addField(copy.goals.why));
    await user.type(
      await screen.findByRole("textbox", { name: copy.goals.why }),
      "Keep up with my kids.",
    );
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() =>
      expect(sent("/api/goal-fields")).toEqual([
        { path: "goals/sample-goal.md", base: BARE_GOAL.hash, why: "Keep up with my kids." },
      ]),
    );
  });
});

describe("goal page when", () => {
  it("a goal with no when shows Add when, and Save sends the typed when", async () => {
    const user = userEvent.setup({ delay: null });
    render(<GoalScreen />);
    await openSheet(user, copy.goals.fields.addField("When"));
    const box = await screen.findByRole("textbox", { name: copy.goals.fields.when });
    await user.type(box, "next spring");
    await user.click(screen.getByRole("button", { name: copy.common.save }));
    await vi.waitFor(() =>
      expect(sent("/api/goal-fields")).toEqual([
        { path: "goals/sample-goal.md", base: SAMPLE_GOAL.hash, when: "next spring" },
      ]),
    );
  });

  it("a goal with a when shows it as page text that opens the When sheet with it filled in", async () => {
    server.mockImplementation((url: string) =>
      url.startsWith("/api/goals/")
        ? Promise.resolve(reply(200, { ...SAMPLE_GOAL, when: "next spring" }))
        : Promise.resolve(answer(url)),
    );
    const user = userEvent.setup({ delay: null });
    await openRow(user, copy.goals.fields.when);
    expect(await screen.findByRole("textbox", { name: copy.goals.fields.when })).toHaveValue(
      "next spring",
    );
  });
});
