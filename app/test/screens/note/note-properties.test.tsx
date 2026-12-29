import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { NoteRead } from "@/screens/note/note-read.tsx";
import {
  endEditTest,
  pickRow,
  serve,
  startEditTest,
  tapUndo,
  toasts,
} from "../../edit-sheet-setup.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { resizeTo, SMALL, TWO_PARTS } from "../../shell/split/wide-shell.tsx";

const RELATED = "# Related\n\n- [Mika Laine](../people/mika-laine.md)\n";
const WALK = note("journal/walk.md", `Walked home.\n\n${RELATED}`, {
  title: "Walk",
  type: "Journal",
  meta: { date: "2026-11-04T18:20" },
});
const MIKA = note("people/mika-laine.md", "", { title: "Mika Laine", type: "Person" });
const SAM = note("people/sam-ito.md", "", { title: "Sam Ito", type: "Person" });

beforeAll(unlockTestVault);
beforeEach(async () => {
  await startEditTest([WALK, MIKA, SAM]);
});
afterEach(async () => {
  await endEditTest();
  vi.restoreAllMocks();
});

function open(rem: number) {
  resizeTo(rem);
  const notes = [WALK, MIKA, SAM];
  const sent = serve(notes, (_url, body) => {
    notes[0] = { ...WALK, ...body, hash: "sha-1" };
    return reply(200, { ...notes[0], undo_id: "4f1c9a2e" });
  });
  render(<NoteRead path={WALK.path} />);
  return { sent, user: userEvent.setup({ delay: null, pointerEventsCheck: 0 }) };
}

describe("the property list of a note", () => {
  it("a small screen shows no property list", async () => {
    open(SMALL);
    expect(await screen.findByText("Walked home.")).toBeVisible();
    expect(screen.queryByRole("list", { name: copy.notes.properties })).toBeNull();
  });

  it("a new date on a wide screen is saved at once, and Undo is offered", async () => {
    const { sent, user } = open(TWO_PARTS);
    await screen.findByRole("list", { name: copy.notes.properties });
    await pickRow(user, /When$/, /November 2, 2026/);

    await waitFor(() => expect(toasts()).toEqual([copy.toast.savedTo(WALK.title)]));
    expect(sent.map(({ url, body }) => [url, body])).toEqual([
      [
        `/api/notes/${WALK.path}`,
        expect.objectContaining({ body: WALK.body, date: "2026-11-02", base: WALK.hash }),
      ],
    ]);
    tapUndo();
    await waitFor(() => expect(sent.at(-1)?.url).toBe("/api/undo"));
  });

  it("a new link on a wide screen replaces the first related link", async () => {
    const { sent, user } = open(TWO_PARTS);
    await screen.findByRole("list", { name: copy.notes.properties });
    await pickRow(user, /Linked to$/, /Sam Ito/);

    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]?.body).toMatchObject({
      body: "Walked home.\n\n# Related\n\n- [Sam Ito](../people/sam-ito.md)\n",
      related: SAM.path,
    });
  });
});
