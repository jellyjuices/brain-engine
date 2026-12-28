import "fake-indexeddb/auto";
import { screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it } from "vitest";
import { copy } from "@/content/index.ts";
import { openEditor } from "@/lib/flows/notes/edit-flow.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { getNote } from "@/lib/storage/store.ts";
import { getConflict } from "@/lib/sync/conflict.ts";
import {
  endEditTest,
  openedSheet,
  pickRow,
  serve,
  startEditTest,
  tapSave,
  tapUndo,
  toasts,
  waiting,
  WAYS_OUT,
} from "../../../edit-sheet-setup.ts";
import { note, unlockTestVault } from "../../../helpers.ts";
import { typeInto } from "../../../live-box.ts";
import { reply } from "../../../shell/shell-setup.tsx";

const POOL = note("resources/pool-hours.md", "Open from 7 to 2.\n", {
  title: "Pool hours",
  type: "Note",
  tags: ["family"],
});
const REC = note("places/rec-centre.md", "", { title: "Rec centre", type: "Place" });
const CHANGED = "Open from 8 to 2.\n\n#family\n";
const LINKED = `${CHANGED}\n# Related\n\n- [Rec centre](../places/rec-centre.md)\n`;

beforeAll(unlockTestVault);
beforeEach(() => startEditTest([POOL, REC]));
afterEach(endEditTest);

function open() {
  return openedSheet(() => openEditor(POOL.path));
}

function textBox() {
  return screen.getByRole("textbox", { name: copy.notes.editNote });
}

describe("Edit on a note", () => {
  it("a new name, text and link are one write, with the tag in the text and one Undo", async () => {
    const sent = serve([], (url) =>
      url.startsWith("/api/notes/")
        ? reply(200, { ...POOL, body: LINKED, hash: "sha-2", undo_id: "9b1e" })
        : undefined,
    );
    const { box, user, done } = await open();
    typeInto(box, "Pool hours in winter");
    typeInto(textBox(), CHANGED);
    await pickRow(user, /Linked to/, /Rec centre/);
    await tapSave(user);
    await done;
    expect(sent).toEqual([
      {
        url: `/api/notes/${POOL.path}`,
        body: {
          body: LINKED,
          base: POOL.hash,
          tags: [],
          title: "Pool hours in winter",
          related: REC.path,
          client_id: expect.any(String),
        },
      },
    ]);
    expect(toasts()).toEqual([copy.toast.savedTo("Pool hours in winter")]);
    tapUndo();
    await waitFor(() => expect(sent.at(-1)).toEqual({ url: "/api/undo", body: { id: "9b1e" } }));
  });

  it("a look with no change writes nothing, also with a tag that is only in the frontmatter", async () => {
    const { user, done } = await open();
    await WAYS_OUT[0]!.leave(user);
    await done;
    expect([await waiting(), toasts()]).toEqual([[], []]);
  });

  it("a note that changed on the home server opens the page that asks which one to keep", async () => {
    const current = { ...POOL, body: "Closed for repairs.\n", hash: "sha-other" };
    serve([current, REC], (url) =>
      url.startsWith("/api/notes/") ? reply(409, { error: "Changed", current }) : undefined,
    );
    const { user, done } = await open();
    typeInto(textBox(), CHANGED);
    await tapSave(user);
    await done;
    await waitFor(() => expect(location.pathname).toBe(noteHref(POOL.path)));
    expect(await getConflict(POOL.path)).toMatchObject({ mine: CHANGED, current });
  });

  it("offline it shows at once and says that it waits", async () => {
    const { user, done } = await open();
    typeInto(textBox(), CHANGED);
    await tapSave(user);
    await done;
    expect(await getNote(POOL.path)).toMatchObject({ body: CHANGED, tags: [] });
    expect(toasts()).toEqual([copy.common.offlineSyncing]);
  });
});
