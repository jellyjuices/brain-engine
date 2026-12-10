import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { CheckScreen } from "@/screens/check/check.tsx";
import { setCareOn } from "@/lib/platform/care.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  ANSWER_ID,
  answerGroup,
  ENRICH_ID,
  enrichGroup,
  FACT_ID,
  groupsServer,
  heldReply,
  home,
  journal,
  keepBox,
  money,
  park,
  sam,
  splitGroup,
  SPLIT_ID,
  TODO_ID,
  untick,
} from "../../found-helpers.ts";

const TODO = "Ask Sam for the trail map";
const FACT = "The river path is lit until 9";

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  localStorage.clear();
  resetGroups();
  clearToasts();
  await clearStore();
  await putNotes([journal(), sam, park, money, home]);
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function open(id = SPLIT_ID) {
  history.replaceState(null, "", `/check/${id}`);
  render(<CheckScreen />);
  await screen.findByText(/^Found in/);
}

function todoRow() {
  return screen.getByRole("button", { name: TODO }).closest("li")!;
}

describe("the check screen", () => {
  it("says what was found and where it came from", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });

    await open();

    expect([
      screen.getByRole("heading", { level: 2 }).textContent,
      screen.getByText(/Found in/).textContent,
    ]).toEqual([
      "Add a new to-do and a note?",
      "Found in your journal entry “Walk after work”, Mon Nov 23. Each goes to the subject shown.",
    ]);
  });

  it("draws no step count, like a builder step with one step", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });

    await open();

    expect([screen.queryByRole("progressbar"), screen.queryByText(/^Step \d/)]).toEqual([
      null,
      null,
    ]);
  });

  it("counts a kept item with no subject as another place, so the button names no one subject", async () => {
    const group = splitGroup();
    const [todo, fact] = group.items!;
    groupsServer({
      helper: "on",
      groups: [{ ...group, items: [todo!, { ...fact!, into: undefined, subject: undefined }] }],
    });

    await open();

    expect(screen.getByRole("button", { name: "Add 2 to your brain" })).toBeVisible();
  });

  it("starts with every item kept", async () => {
    groupsServer({ helper: "on", groups: [splitGroup()] });

    await open();

    expect([
      keepBox(TODO).getAttribute("aria-checked"),
      keepBox(FACT).getAttribute("aria-checked"),
    ]).toEqual(["true", "true"]);
  });

  it("keeps a removed item in place with its box empty, and its group count drops", async () => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await open();

    await user.click(keepBox(FACT));

    const notes = screen.getByRole("heading", { name: /^Notes/ });
    expect([
      keepBox(FACT).getAttribute("aria-checked"),
      screen.getByText(FACT).isConnected,
      notes.textContent,
    ]).toEqual(["false", true, "Notes0"]);
  });

  it.each([
    ["every item kept", [], "Add 2 to your brain"],
    ["only the to-do for Sam kept", [FACT], "Add 1 to Sam"],
    ["nothing kept", [FACT, TODO], "Done"],
  ])("with %s, the button says what it adds", async (_case, removed, words) => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await open();

    await untick(user, removed);

    expect(screen.getByRole("button", { name: words })).toBeVisible();
  });

  it("a subject pick moves the item, keeps it and clears its check mark", async () => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await open();
    await user.click(keepBox(TODO));

    await user.click(screen.getByRole("button", { name: TODO }));
    await user.click(
      await within(await screen.findByRole("dialog")).findByRole("button", {
        name: /Riverside Park/,
      }),
    );

    await waitFor(() => expect(keepBox(TODO)).toHaveAttribute("aria-checked", "true"));
    expect([
      within(todoRow()).queryByText("Sam"),
      within(todoRow()).getByText("Riverside Park").isConnected,
      within(todoRow()).queryByText(copy.found.unsure),
    ]).toEqual([null, true, null]);
  });

  it("keeps the ticks and subject changes on this device after going back", async () => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [splitGroup()] });
    await open();
    await user.click(keepBox(FACT));
    cleanup();

    await open();

    await waitFor(() => expect(keepBox(FACT)).toHaveAttribute("aria-checked", "false"));
  });

  it("names Goals for a goal idea and shows it with no subject to change", async () => {
    groupsServer({ helper: "on", groups: [answerGroup()] });

    await open(ANSWER_ID);

    const idea = screen.getByText("Save for a trip").closest("li")!;
    expect([
      within(idea).getByText(copy.found.goals).isConnected,
      within(idea).queryByRole("button"),
    ]).toEqual([true, null]);
  });
});

describe("the 9-8-8 line on the check screen", () => {
  it.each([
    ["shows", true, 2],
    ["hides", false, 0],
  ])("%s the 9-8-8 line for a care answer when 9-8-8 help is on: %s", async (_case, on, links) => {
    setCareOn(on);
    groupsServer({ helper: "on", groups: [answerGroup({ care: true })] });

    await open(ANSWER_ID);

    expect(screen.queryAllByRole("link", { name: /9-8-8/ })).toHaveLength(links);
  });
});

describe("the check screen for a resource", () => {
  it.each([
    ["an enrich group", enrichGroup(), "Thu Nov 26"],
    [
      "a break-up of the resource",
      splitGroup({ source: { note: "resources/shed-plan.md", title: "Shed plan" } }),
      "Mon Nov 23",
    ],
  ])("says %s was found in your resource", async (_case, group, day) => {
    groupsServer({ helper: "on", groups: [group] });

    await open(group.id);

    expect(screen.getByText(/Found in/).textContent).toBe(
      `Found in your resource “Shed plan”, ${day}. Each goes to the subject shown.`,
    );
  });

  it("sends the keep with no journal note", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [enrichGroup()] });
    server.on("/api/groups/keep", () =>
      Response.json({ group: ENRICH_ID, kept: 1, goal_ideas: [] }),
    );
    await open(ENRICH_ID);

    await user.click(screen.getByRole("button", { name: "Add 1 to Riverside Park" }));

    await waitFor(() =>
      expect(server.sent("/api/groups/keep")).toEqual([
        { id: ENRICH_ID, run: 1, keep: [FACT_ID], into: {} },
      ]),
    );
  });
});

describe("the add button", () => {
  it("sends one keep with the run and the kept ids, and is busy while it sends", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [splitGroup({ run: 2 })] });
    const held = heldReply();
    server.on("/api/groups/keep", () => held.promise);
    await open();
    const button = screen.getByRole("button", { name: "Add 2 to your brain" });

    await user.dblClick(button);

    await waitFor(() => expect(server.sent("/api/groups/keep")).toHaveLength(1));
    expect([server.sent("/api/groups/keep"), button.getAttribute("aria-busy")]).toEqual([
      [{ id: SPLIT_ID, run: 2, keep: [TODO_ID, FACT_ID], into: {} }],
      "true",
    ]);
    held.resolve(Response.json({ group: SPLIT_ID, kept: 2, goal_ideas: [] }));
  });

  it("sends each changed subject with the item it moved", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [splitGroup()] });
    server.on("/api/groups/keep", () =>
      Response.json({ group: SPLIT_ID, kept: 2, goal_ideas: [] }),
    );
    await open();
    await user.click(screen.getByRole("button", { name: TODO }));
    await user.click(
      await within(await screen.findByRole("dialog")).findByRole("button", {
        name: /Riverside Park/,
      }),
    );

    await user.click(await screen.findByRole("button", { name: "Add 2 to Riverside Park" }));

    await waitFor(() =>
      expect(server.sent("/api/groups/keep")).toEqual([
        { id: SPLIT_ID, run: 1, keep: [TODO_ID, FACT_ID], into: { [TODO_ID]: park.path } },
      ]),
    );
  });
});
