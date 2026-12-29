import "fake-indexeddb/auto";
import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { editTodo } from "@/lib/flows/todos/edit-todo-flow.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { goTab, HOME } from "@/lib/platform/router.ts";
import {
  endEditTest,
  openedSheet,
  startEditTest,
  tapSave,
  tapX,
  titleBox,
  toasts,
  waiting,
  WAYS_OUT,
} from "../../../edit-sheet-setup.ts";
import { note, tapWhenReady, unlockTestVault } from "../../../helpers.ts";
import { typeInto } from "../../../live-box.ts";

const ROOF = "Call the roofer";
const SHED = note("projects/garden-shed.md", `# To-dos\n\n- [ ] ${ROOF}\n`, {
  title: "Garden shed",
  type: "Project",
});
const MIKA = note("people/mika-laine.md", "", { title: "Mika Laine", type: "Person" });
const ask = copy.goals.fields;

beforeAll(unlockTestVault);
beforeEach(() => startEditTest([SHED, MIKA]));
afterEach(endEditTest);

function open() {
  return openedSheet(() =>
    editTodo(makeTodo({ text: ROOF, path: SHED.path, subject: SHED.title })),
  );
}

async function sentTexts() {
  return (await waiting()).map(({ payload }) => (payload as { text?: string }).text);
}

describe("a way out of the edit sheet", () => {
  it.each([{ way: "the checkmark", leave: tapSave }, ...WAYS_OUT])(
    "$way saves the new name once",
    async ({ leave }) => {
      const { box, user, done } = await open();
      typeInto(box, "Call the roofer about tiles");
      await leave(user);
      await done;
      expect(await sentTexts()).toEqual(["Call the roofer about tiles"]);
    },
  );

  it.each([{ way: "the checkmark", leave: tapSave }, { way: "the X", leave: tapX }, WAYS_OUT[2]!])(
    "$way with no change writes nothing and says nothing",
    async ({ leave }) => {
      const { user, done } = await open();
      await leave(user);
      await done;
      expect([await waiting(), toasts()]).toEqual([[], []]);
      await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
    },
  );

  it.each(WAYS_OUT)("$way with an empty name keeps the sheet open", async ({ leave }) => {
    const { box, user } = await open();
    typeInto(box, "");
    await leave(user);
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.notes.needsName);
    expect(await waiting()).toEqual([]);
  });

  it("the X asks after a change, Keep editing brings the words back, and Leave drops them", async () => {
    const { box, user, done } = await open();
    typeInto(box, "Call the roofer again");
    await tapX(user);
    await tapWhenReady(user, ask.keepEditing);
    expect(await titleBox()).toHaveTextContent("Call the roofer again");
    await tapWhenReady(user, copy.common.close);
    await tapWhenReady(user, ask.leave);
    await done;
    expect(await waiting()).toEqual([]);
  });

  it("Escape closes an open @ list first and keeps the sheet", async () => {
    const { box, user } = await open();
    typeInto(box, "Ask @Mik");
    const found = { name: copy.notes.mentionList };
    await screen.findByRole("list", found);
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("list", found)).toBeNull());
    expect(await titleBox()).toHaveTextContent("Ask @Mik");
    expect(await waiting()).toEqual([]);
  });
});

describe("a tab change with the edit sheet open", () => {
  it("saves, closes the sheet and changes the tab", async () => {
    const { box, done } = await open();
    typeInto(box, "Call the roofer about tiles");
    goTab("/brain");
    await done;
    await waitFor(() => expect(location.pathname).toBe("/brain"));
    expect(await sentTexts()).toEqual(["Call the roofer about tiles"]);
  });

  it("with an empty name stays on the tab, shows the message, and back still reaches the sheet", async () => {
    const { box, user, done } = await open();
    typeInto(box, "");
    goTab("/brain");
    expect(await screen.findByRole("alert")).toHaveTextContent(copy.notes.needsName);
    expect([location.pathname, history.state]).toEqual([
      HOME,
      expect.objectContaining({ layer: true }),
    ]);
    typeInto(box, "Call the roofer tomorrow");
    await WAYS_OUT[3]!.leave(user);
    await done;
    expect([location.pathname, await sentTexts()]).toEqual([HOME, ["Call the roofer tomorrow"]]);
  });
});
