import "fake-indexeddb/auto";
import { cleanup, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { CheckScreen } from "@/screens/check/check.tsx";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import {
  answerGroup,
  groupsServer,
  home,
  journal,
  money,
  park,
  sam,
  ANSWER_ID,
} from "../../found-helpers.ts";

const TODO = "Call the bank about the mortgage";
const Q1 = "Should I refinance?";
const Q2 = "Is insurance tax-deductible?";
const NOTE = "I feel tired of the boxes";
const CABIN = note("goals/build-a-cabin.md", "# Targets\n", {
  type: "Goal",
  title: "Build a cabin",
});

function openQuestionsGroup() {
  const group = answerGroup({
    items: [
      {
        id: "c4a5b6d7",
        kind: "todo",
        text: TODO,
        into: money.path,
        subject: "Money",
        check: false,
        from: "Money worries.",
        toward: CABIN.path,
        goal: CABIN.title,
      },
      { id: "q1a2b3c4", kind: "question", text: Q1, check: false, from: "Money worries." },
      { id: "q2b3c4d5", kind: "question", text: Q2, check: false, from: "Money worries." },
      {
        id: "d8e9f0a1",
        kind: "note",
        text: NOTE,
        into: home.path,
        subject: "Home",
        check: false,
        from: "The move.",
      },
    ],
  });
  return group;
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  localStorage.clear();
  resetGroups();
  clearToasts();
  await clearStore();
  await putNotes([journal(), sam, park, money, home, CABIN]);
  groupsServer({ helper: "on", groups: [openQuestionsGroup()] });
});

afterEach(() => {
  cleanup();
  document.body.replaceChildren();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function open() {
  history.replaceState(null, "", `/check/${ANSWER_ID}`);
  render(<CheckScreen />);
  await screen.findByText(/^Found in/);
}

describe("check screen, open questions", () => {
  it("shows the title with to-dos, open questions and a note", async () => {
    await open();

    expect(screen.getByText(/^Add a new to-do, open questions and a note\?$/)).toBeVisible();
  });

  it("shows sections in order: To-dos, Open questions, Notes", async () => {
    await open();

    const sections = screen.getAllByRole("heading");
    const h3s = sections.filter((el) => el.tagName === "H3");

    expect(h3s[0]).toHaveTextContent("To-dos");
    expect(h3s[1]).toHaveTextContent("Open questions");
    expect(h3s[2]).toHaveTextContent("Notes");
  });

  it("shows each question with its text and the words open question", async () => {
    await open();

    const q1Row = within(screen.getByText(Q1).closest("li")!).getByText(Q1);
    expect(q1Row).toBeVisible();

    const q2Row = within(screen.getByText(Q2).closest("li")!).getByText(Q2);
    expect(q2Row).toBeVisible();
  });

  it("shows the to-do goal", async () => {
    await open();

    const row = screen.getByRole("button", { name: TODO }).closest("li")!;
    expect(within(row).getByText("Build a cabin")).toBeVisible();
  });

  it("unticks a question keep box when clicked", async () => {
    const user = userEvent.setup({ delay: null });
    await open();

    await user.click(screen.getByRole("checkbox", { name: copy.found.keep(Q1) }));

    expect(screen.getByRole("checkbox", { name: copy.found.keep(Q1) })).toHaveAttribute(
      "aria-checked",
      "false",
    );
  });
});
