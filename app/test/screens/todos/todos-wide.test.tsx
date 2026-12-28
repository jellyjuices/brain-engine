import "fake-indexeddb/auto";
import { act, screen, waitFor, within } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { todoHref } from "@/lib/flows/todos/todo-address.ts";
import { longDate } from "@/lib/notes/model.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { closeSheets } from "../../close-sheets.ts";
import { endScreenTest, note, NOW, unlockTestVault } from "../../helpers.ts";
import { typeInto, typeMore } from "../../live-box.ts";
import { resetShell } from "../../shell/shell-setup.tsx";
import {
  ONE_PART,
  openApp,
  pressBack,
  resizeTo,
  SMALL,
  TWO_PARTS,
} from "../../shell/split/wide-shell.tsx";

const HOME_NOTE = "areas/fitness.md";
const PLAN = "Answer the sample letter";
const ITEM = "Buy a sample item";
const CALL = "Call the sample clinic";
const CAFE = "Réserver le café #7 :: Zoé & Léo";
const DUE = [PLAN, ITEM, CALL];

function fitness(...lines: string[]) {
  return note(HOME_NOTE, `# To-dos\n\n${lines.join("\n")}\n`, { type: "Area", title: "Fitness" });
}

function due(text: string) {
  return `- [ ] ${text} · due ${NOW}`;
}

function refOf(text: string) {
  return `${HOME_NOTE}::${text}`;
}

function opened() {
  return new URLSearchParams(location.search).get("open");
}

function row(name: string) {
  return screen.findByRole("link", { name });
}

function inList() {
  return within(screen.getByRole("region", { name: copy.todos.title }));
}

function openRow() {
  return inList().getByRole("link", { current: "page" });
}

function openPart(name: string) {
  return screen.findByRole("region", { name });
}

async function tapUndo(user: UserEvent) {
  const undo = await screen.findByText(copy.common.undo);
  await waitFor(() => user.click(undo));
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date(`${NOW}T09:00:00`));
  vi.stubGlobal(
    "fetch",
    vi.fn(() => Promise.reject(new TypeError("offline"))),
  );
  await clearStore();
  await putNotes([fitness(...DUE.map(due), `- [ ] ${CAFE}`)]);
});

afterEach(async () => {
  await endScreenTest();
  await closeSheets();
  clearToasts();
  resetShell();
  resizeTo(64);
});

describe("To-dos in two parts", () => {
  it("with no pick the first row is open, and the address and the focus stay", async () => {
    openApp(TWO_PARTS);
    expect(await openPart(PLAN)).toBeVisible();
    expect(openRow()).toHaveAccessibleName(PLAN);
    expect([location.search, document.activeElement]).toEqual(["", document.body]);
  });

  it("a second pick replaces the first, so one back shows the list with no pick", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS);
    await user.click(await row(ITEM));
    expect([opened(), openRow()]).toEqual([refOf(ITEM), await row(ITEM)]);
    await user.click(await row(CALL));
    expect(await openPart(CALL)).toBeVisible();
    expect(openRow()).toHaveFocus();
    await pressBack();
    expect([location.pathname, location.search]).toEqual(["/todos", ""]);
    expect(await openPart(PLAN)).toBeVisible();
  });

  it("a pick of an event opens it beside the list, with its day and no Done", async () => {
    const user = userEvent.setup({ delay: null });
    const visit = "events/dentist-visit.md";
    const meta = { type: "Event", date: NOW, status: "upcoming" };
    await putNotes([
      note(visit, "# Prep\n\nBring the sample card.\n", {
        type: "Event",
        title: "Dentist visit",
        meta,
      }),
    ]);
    openApp(TWO_PARTS);
    await user.click(await row("Dentist visit"));
    const part = within(await openPart("Dentist visit"));
    expect(part.getByText("Bring the sample card.")).toBeVisible();
    expect(part.getByText(longDate(NOW))).toBeVisible();
    expect(part.queryByRole("button", { name: copy.common.done })).toBeNull();
    expect([opened(), openRow()]).toEqual([visit, await row("Dentist visit")]);
  });

  it("Done on the open to-do opens the next row, and Undo does not take the focus", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS, todoHref(refOf(ITEM)));
    const part = await openPart(ITEM);
    await user.click(within(part).getByRole("button", { name: copy.common.done }));
    expect(await openPart(CALL)).toHaveFocus();
    await tapUndo(user);
    expect(await row(ITEM)).toBeVisible();
    expect(await openPart(ITEM)).toHaveFocus();
  });

  it("an edit of the text puts the new ref in the address, and Undo puts back the old", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS, todoHref(refOf(ITEM)));
    const part = await openPart(ITEM);
    await user.click(within(part).getByRole("button", { name: copy.notes.options }));
    await user.click(await screen.findByRole("button", { name: copy.common.edit }));
    typeInto(await screen.findByRole("textbox", { name: copy.notes.editTitle }), "Buy two items");
    await user.keyboard("{Enter}");
    await waitFor(() => expect(opened()).toBe(refOf("Buy two items")));
    await waitFor(async () => expect(await openPart("Buy two items")).toHaveFocus());
    await tapUndo(user);
    await waitFor(() => expect(opened()).toBe(refOf(ITEM)));
  });

  it("with no rows the list shows alone, and a change of view opens its first row", async () => {
    const user = userEvent.setup({ delay: null });
    await putNotes([fitness(`- [ ] ${CAFE}`)]);
    openApp(TWO_PARTS, todoHref("areas/gone.md::Gone"));
    expect(await screen.findByText(copy.todos.emptyToday)).toBeVisible();
    expect(screen.queryByRole("button", { name: copy.common.done })).toBeNull();
    await user.click(screen.getByRole("tab", { name: copy.common.noDate }));
    expect(await screen.findByRole("button", { name: copy.common.done })).toBeVisible();
    expect(location.search).toBe("");
  });

  it("the keyboard goes through the list and ticks two to-dos with no lost focus", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS);
    (await row(PLAN)).focus();
    await user.keyboard("{Enter}");
    expect(opened()).toBe(refOf(PLAN));
    await user.tab({ shift: true });
    await user.keyboard(" ");
    await waitFor(() => expect(inList().getByRole("checkbox", { name: ITEM })).toHaveFocus());
    await user.keyboard(" ");
    await waitFor(() => expect(inList().getByRole("checkbox", { name: CALL })).toHaveFocus());
    expect(openRow()).toHaveAccessibleName(CALL);
    const { body } = (await getNote(HOME_NOTE))!;
    expect(body.match(/\[x\] [^·]+/g)).toEqual([`[x] ${PLAN} `, `[x] ${ITEM} `]);
  });

  it("a shared link opens a to-do with signs and accents, in the view that has it", async () => {
    openApp(TWO_PARTS, todoHref(refOf(CAFE)));
    await waitFor(() =>
      expect(screen.getByRole("tab", { selected: true })).toHaveTextContent(copy.common.noDate),
    );
    expect(openRow()).toHaveAttribute("href", todoHref(refOf(CAFE)));
    expect(opened()).toBe(refOf(CAFE));
  });

  it("a sync that adds a row on top keeps the same to-do open", async () => {
    openApp(TWO_PARTS);
    await openPart(PLAN);
    await act(() => putNotes([fitness(due("Add a sample photo"), ...DUE.map(due))]));
    expect(await row("Add a sample photo")).toBeVisible();
    expect(openRow()).toHaveAccessibleName(PLAN);
  });

  it("a click with Cmd is left to the browser", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS, todoHref(refOf(ITEM)));
    const link = await row(CALL);
    const left: boolean[] = [];
    window.addEventListener(
      "click",
      (event) => {
        left.push(!event.defaultPrevented);
        event.preventDefault();
      },
      { once: true },
    );
    await user.keyboard("{Meta>}");
    await user.click(link);
    expect([left, opened()]).toEqual([[true], refOf(ITEM)]);
  });
});

describe("To-dos in one part", () => {
  it("a pick shows the to-do with a back button, which goes back to its row", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(ONE_PART);
    await user.click(await screen.findByRole("button", { name: ITEM }));
    expect(await openPart(ITEM)).toHaveFocus();
    expect(screen.queryByRole("heading", { name: copy.todos.title })).toBeNull();
    await user.click(screen.getByRole("button", { name: copy.common.back }));
    await waitFor(() => expect(screen.getByRole("button", { name: ITEM })).toHaveFocus());
    expect(location.search).toBe("");
  });

  it("a fold from two parts keeps the open to-do and the words in its sheet", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(TWO_PARTS, todoHref(refOf(ITEM)));
    const part = await openPart(ITEM);
    await user.click(within(part).getByRole("button", { name: copy.notes.options }));
    await user.click(await screen.findByRole("button", { name: copy.common.edit }));
    typeMore(await screen.findByRole("textbox", { name: copy.notes.editTitle }), " today");
    resizeTo(SMALL);
    expect(screen.getByRole("textbox", { name: copy.notes.editTitle })).toHaveTextContent(
      `${ITEM} today`,
    );
    expect([opened(), part.isConnected]).toEqual([refOf(ITEM), true]);
  });

  it("on a small screen a tap on a to-do opens its note", async () => {
    const user = userEvent.setup({ delay: null });
    openApp(SMALL);
    await user.click(await screen.findByRole("button", { name: ITEM }));
    expect(location.pathname).toBe(`/note/${HOME_NOTE}`);
  });
});
