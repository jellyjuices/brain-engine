import "fake-indexeddb/auto";
import { waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { editTodo } from "@/lib/flows/todos/edit-todo-flow.ts";
import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { flush } from "@/lib/sync/outbox.ts";
import {
  endEditTest,
  openedSheet,
  pickRow,
  serve,
  startEditTest,
  tapSave,
  tapUndo,
  tapX,
  titleBox,
  toasts,
  waiting,
} from "../../../edit-sheet-setup.ts";
import { note, tapWhenReady, unlockTestVault } from "../../../helpers.ts";
import { typeInto } from "../../../live-box.ts";
import { reply } from "../../../shell/shell-setup.tsx";

const CLINIC = "Call the clinic #health";
const GARDEN = note("places/garden.md", `# To-dos\n\n- [ ] ${CLINIC} · due 2026-11-09\n`, {
  title: "Garden",
  type: "Place",
});
const MIKA = note("people/mika-laine.md", "# To-dos\n", { title: "Mika Laine", type: "Person" });
const RACE = note("goals/race.md", "", {
  title: "Run a 10 km race",
  type: "Goal",
  meta: { status: "active" },
});
const NOTES = [GARDEN, MIKA, RACE];
const REF = `${GARDEN.path}::${CLINIC}`;
const todo = makeTodo({ text: CLINIC, path: GARDEN.path, subject: "Garden" });

beforeAll(unlockTestVault);
beforeEach(() => startEditTest(NOTES));
afterEach(endEditTest);

function open() {
  return openedSheet(() => editTodo(todo));
}

async function bodyOf(path: string) {
  return (await getNote(path))?.body;
}

describe("one save of a to-do", () => {
  it("a new name, date, link and priority are one write with one Undo", async () => {
    const sent = serve([]);
    const { box, user, done } = await open();
    typeInto(box, "Call the new clinic #health");
    await pickRow(user, /When$/, copy.common.tomorrow);
    await pickRow(user, /Linked to/, /Mika Laine/);
    await pickRow(user, /Priority/, /^High/);
    await tapSave(user);
    await done;
    expect(sent).toEqual([
      {
        url: "/api/edit-todo",
        body: {
          ref: REF,
          text: "Call the new clinic #health",
          when: "2026-11-06",
          priority: "high",
          into: MIKA.path,
          client_id: expect.any(String),
        },
      },
    ]);
    expect(toasts()).toEqual([copy.toast.savedTo("Call the new clinic #health")]);
    tapUndo();
    await waitFor(() => expect(sent.at(-1)?.url).toBe("/api/undo"));
    expect(sent).toHaveLength(2);
  });

  it("offline it shows at once, waits as one write, and Undo takes it out", async () => {
    const { box, user, done } = await open();
    typeInto(box, "Ask @Mika Laine #family");
    await pickRow(user, /Linked to/, /Run a 10 km race/);
    await tapSave(user);
    await done;
    expect(await bodyOf(GARDEN.path)).toBe(
      "# To-dos\n\n- [ ] Ask @Mika Laine #family · toward [Run a 10 km race](../goals/race.md) · due 2026-11-09\n",
    );
    expect(await waiting()).toHaveLength(1);
    expect(toasts()).toEqual([copy.common.offlineSyncing]);
    tapUndo();
    await waitFor(async () => expect(await bodyOf(GARDEN.path)).toBe(GARDEN.body));
    expect(await waiting()).toEqual([]);
  });

  it("a name in the text shows as @Name and stays a link in the file", async () => {
    const linked = "Call [Mika Laine](../people/mika-laine.md) #health";
    await putNotes([{ ...GARDEN, body: `# To-dos\n\n- [ ] ${linked}\n` }]);
    const { box, user, done } = await openedSheet(() =>
      editTodo(makeTodo({ text: linked, path: GARDEN.path, subject: "Garden" })),
    );
    expect(box).toHaveTextContent("Call @Mika Laine #health");
    typeInto(box, "Call @Mika Laine today #health");
    await tapSave(user);
    await done;
    expect(await bodyOf(GARDEN.path)).toContain(
      "- [ ] Call [Mika Laine](../people/mika-laine.md) today #health\n",
    );
  });

  it("a write whose answer was lost goes again with the same client_id", async () => {
    const { box, user, done } = await open();
    typeInto(box, "Call the new clinic");
    let isLost = true;
    const sent = serve([], () => {
      if (!isLost) return undefined;
      isLost = false;
      throw new TypeError("offline");
    });
    await tapSave(user);
    await done;
    await flush();
    const ids = sent.filter(({ url }) => url === "/api/edit-todo").map((one) => one.body.client_id);
    expect([ids.length, new Set(ids).size]).toEqual([2, 1]);
  });

  it.each([
    {
      name: "a to-do that moved on the home server",
      status: 400,
      error: `"${CLINIC}" is no longer in ${GARDEN.path}. Refresh the list.`,
      words: copy.line.noRoom,
    },
    {
      name: "a link to a note that is gone",
      status: 404,
      error: `No note at ${MIKA.path}.`,
      words: copy.notes.linkGone,
    },
  ])("$name says so and puts back the local copy", async ({ status, error, words }) => {
    serve(NOTES, (url) => (url === "/api/edit-todo" ? reply(status, { error }) : undefined));
    const { user, done } = await open();
    await pickRow(user, /Linked to/, /Mika Laine/);
    await tapSave(user);
    await done;
    expect(toasts()).toEqual([words]);
    expect([await bodyOf(GARDEN.path), await bodyOf(MIKA.path)]).toEqual([GARDEN.body, MIKA.body]);
  });

  it("words typed before the app closed are there when the sheet opens again", async () => {
    const { box, user, done } = await open();
    typeInto(box, "Call the clinic near school");
    const kept = await waitFor(async () => {
      const draft = await readDraft(`sheet/${REF}`);
      expect(draft).not.toBeNull();
      return draft;
    });
    await tapX(user);
    await tapWhenReady(user, copy.goals.fields.leave);
    await done;
    await storeDraft(`sheet/${REF}`, kept);
    void editTodo(todo);
    expect(await titleBox()).toHaveTextContent("Call the clinic near school");
  });
});
