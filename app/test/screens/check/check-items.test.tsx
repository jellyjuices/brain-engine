import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { CheckScreen } from "@/screens/check/check.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { unlockTestVault } from "../../helpers.ts";
import {
  ANSWER_ID,
  answerGroup,
  groupsServer,
  home,
  journal,
  money,
  park,
  sam,
  splitGroup,
  SPLIT_ID,
  TODO_ID,
} from "../../found-helpers.ts";

const TODO = "Ask Sam for the trail map";
const LIKE = "Get the trail map from Sam";
const Q1 = "Should I refinance?";
const Q2 = "Is insurance tax-deductible?";

function withTodo(change: Record<string, unknown>) {
  const group = splitGroup();
  const items = group.items!.map((i) => (i.id === TODO_ID ? { ...i, ...change } : i));
  return { ...group, items };
}

function question(id: string, text: string) {
  return { id, kind: "question" as const, text, check: false, from: "Money worries." };
}

const withQuestions = answerGroup({
  items: [
    {
      id: "c4a5b6d7",
      kind: "todo",
      text: "Call the bank about the mortgage",
      into: money.path,
      subject: "Money",
      check: false,
      from: "Money worries.",
    },
    question("q1a2b3c4", Q1),
    question("q2b3c4d5", Q2),
    {
      id: "d8e9f0a1",
      kind: "note",
      text: "I feel tired of the boxes",
      into: home.path,
      subject: "Home",
      check: false,
      from: "The move.",
    },
  ],
});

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
  return within(screen.getByRole("button", { name: TODO }).closest("li")!);
}

describe("check screen items", () => {
  it("shows a subject the helper proposes as new", async () => {
    const change = {
      into: undefined,
      subject: undefined,
      new: { type: "Topic", name: "Trail maps" },
    };
    groupsServer({ helper: "on", groups: [withTodo(change)] });
    await open();

    expect(todoRow().getByText(copy.found.newSubject("Trail maps"))).toBeVisible();
  });

  it("says when the helper is not sure, and Read again asks for another read", async () => {
    const user = userEvent.setup({ delay: null });
    const server = groupsServer({ helper: "on", groups: [splitGroup()] });
    server.on("/api/jobs/retry", () => Response.json({ job: { id: SPLIT_ID, state: "waiting" } }));
    await open();
    expect(todoRow().getByText(copy.found.unsure)).toBeVisible();

    await user.click(screen.getByRole("button", { name: copy.found.readAgain }));

    await waitFor(() => expect(server.sent("/api/jobs/retry")).toEqual([{ id: SPLIT_ID }]));
  });

  it("leaves a repeat unticked with what it looks like, and ticks it back in", async () => {
    const user = userEvent.setup({ delay: null });
    groupsServer({ helper: "on", groups: [withTodo({ check: false, repeat: LIKE })] });
    await open();
    const box = () => screen.getByRole("checkbox", { name: copy.found.keep(TODO) });
    expect(todoRow().getByText(copy.found.repeat(LIKE))).toBeVisible();
    expect(box()).toHaveAttribute("aria-checked", "false");

    await user.click(box());

    expect(box()).toHaveAttribute("aria-checked", "true");
  });

  it("lists open questions between the to-dos and the notes", async () => {
    groupsServer({ helper: "on", groups: [withQuestions] });
    await open(ANSWER_ID);

    expect(screen.getByText("Add a new to-do, open questions and a note?")).toBeVisible();
    expect(screen.getAllByRole("heading", { level: 3 }).map((h) => h.textContent)).toEqual([
      expect.stringContaining("To-dos"),
      expect.stringContaining("Open questions"),
      expect.stringContaining("Notes"),
    ]);
    expect([screen.getByText(Q1).textContent, screen.getByText(Q2).textContent]).toEqual([Q1, Q2]);
  });
});
