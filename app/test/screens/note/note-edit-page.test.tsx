import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { getNote, putNotes } from "@/lib/storage/store.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { NoteEdit } from "@/screens/note/note-edit.tsx";
import { NoteRead } from "@/screens/note/note-read.tsx";
import { ScreenHost } from "@/shell/screen-host.tsx";
import {
  endEditTest,
  pickRow,
  serve,
  startEditTest,
  tapUndo,
  titleBox,
  toasts,
  waiting,
  type Sent,
} from "../../edit-sheet-setup.ts";
import { note, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { reply } from "../../shell/shell-setup.tsx";

const WALK = note("journal/walk.md", "Walked home.\n", {
  title: "Walk",
  type: "Journal",
  meta: { date: "2026-11-04T18:20" },
});
const MIKA = note("people/mika-laine.md", "Likes the early swim.\n", {
  title: "Mika Laine",
  type: "Person",
  meta: { birthday: "1990-11-20" },
});
const URL_OF_WALK = `/api/notes/${WALK.path}`;
const RELATED = "# Related\n\n- [Mika Laine](../people/mika-laine.md)\n";
const CHANGED = {
  body: `Walked home slowly.\n\n${RELATED}`,
  title: "Walk with Mika",
  date: "2026-11-02",
  related: MIKA.path,
};

beforeAll(unlockTestVault);
beforeEach(async () => {
  await startEditTest([WALK, MIKA]);
  go(noteHref(WALK.path));
});
afterEach(async () => {
  await endEditTest();
  vi.restoreAllMocks();
});

function serveWalk(
  refuses: (body: Record<string, unknown>) => Response | undefined = () => undefined,
) {
  const notes = [WALK, MIKA];
  let count = 0;
  return serve(notes, (url, body) => {
    if (url !== URL_OF_WALK) return undefined;
    const refusal = refuses(body);
    if (refusal) return refusal;
    notes[0] = { ...WALK, ...body, hash: `sha-${(count += 1)}` };
    return reply(200, notes[0]);
  });
}

function saves(sent: Sent[]) {
  return sent.filter(({ url }) => url === URL_OF_WALK).map(({ body }) => body);
}

function textBox() {
  return screen.findByRole("textbox", { name: copy.notes.editNote });
}

async function open() {
  const view = render(<NoteEdit note={WALK} />);
  await waitFor(async () => expect(await textBox()).toHaveFocus());
  return { view, user: userEvent.setup({ delay: null }) };
}

async function changeAll(user: UserEvent) {
  const title = await titleBox();
  title.focus();
  title.textContent = CHANGED.title;
  title.blur();
  typeInto(await textBox(), "Walked home slowly.\n");
  await pickRow(user, /When$/, /November 2, 2026/);
  await pickRow(user, /Linked to/, /Mika Laine/);
  await waitFor(() =>
    expect(screen.getByRole("button", { name: /Linked to/ })).toHaveTextContent("Mika Laine"),
  );
}

describe("the edit page of a journal entry", () => {
  it("title, text, date and link go in one save, and one Undo puts all of them back", async () => {
    const sent = serveWalk();
    const { view, user } = await open();
    await changeAll(user);
    view.unmount();
    await waitFor(() => expect(toasts()).toEqual([copy.toast.savedTo(CHANGED.title)]));
    expect(saves(sent)).toEqual([
      { ...CHANGED, base: WALK.hash, tags: [], client_id: expect.any(String) },
    ]);
    tapUndo();
    await waitFor(() => expect(saves(sent)).toHaveLength(2));
    expect(saves(sent)[1]).toMatchObject({
      body: WALK.body,
      title: WALK.title,
      date: "2026-11-04",
      base: "sha-1",
    });
  });

  it("an offline edit shows at once on this device and sends later", async () => {
    const { view, user } = await open();
    await changeAll(user);
    view.unmount();
    await waitFor(() => expect(toasts()).toEqual([copy.common.offlineSyncing]));
    expect(await getNote(WALK.path)).toMatchObject({
      body: CHANGED.body,
      title: CHANGED.title,
      meta: { date: "2026-11-02T18:20" },
    });
    const sent = serveWalk();
    await flush();
    expect(saves(sent)).toEqual([expect.objectContaining(CHANGED)]);
    expect(await waiting()).toEqual([]);
  });

  it("a link to a note that is gone says so, and the text is still saved", async () => {
    const sent = serveWalk(({ related }) =>
      related ? reply(400, { error: `No note at ${MIKA.path}.` }) : undefined,
    );
    const { view, user } = await open();
    typeInto(await textBox(), "Walked home slowly.\n");
    await pickRow(user, /Linked to/, /Mika Laine/);
    view.unmount();
    await waitFor(() => expect(saves(sent)).toHaveLength(2));
    expect(saves(sent)[1]).toMatchObject({ body: "Walked home slowly.\n" });
    await waitFor(() =>
      expect(toasts()).toEqual([copy.notes.linkGone, copy.toast.savedTo(WALK.title)]),
    );
    expect(await waiting()).toEqual([]);
  });

  it("a draft keeps the title and the date through a closed app", async () => {
    const draft = {
      text: "Half a",
      tags: [],
      base: WALK.hash,
      title: "Long walk",
      date: "2026-11-01",
    };
    await storeDraft(WALK.path, draft);
    const { view } = await open();
    expect(await titleBox()).toHaveTextContent("Long walk");
    expect(screen.getByRole("button", { name: /When$/ })).toHaveTextContent("Sun Nov 1");
    view.unmount();
    await waitFor(async () => expect(await readDraft(WALK.path)).toBeNull());
    expect(await waiting()).toEqual([
      {
        kind: "edit",
        payload: expect.objectContaining({ title: "Long walk", date: "2026-11-01" }),
      },
    ]);
  });
});

describe("a way out of the edit page", () => {
  it.each([
    { way: "Done", leave: (user: UserEvent) => user.click(screen.getByText(copy.common.done)) },
    {
      way: "the back arrow",
      leave: (user: UserEvent) =>
        user.click(screen.getByRole("button", { name: copy.common.back })),
    },
    { way: "Escape", leave: (user: UserEvent) => user.keyboard("{Escape}") },
    { way: "Cmd+Enter", leave: (user: UserEvent) => user.keyboard("{Meta>}{Enter}{/Meta}") },
  ])("$way sends the rest and closes the editor", async ({ leave }) => {
    go(`${noteHref(WALK.path)}?edit=1`);
    const user = userEvent.setup({ delay: null });
    render(<ScreenHost />);
    await waitFor(async () => expect(await textBox()).toHaveFocus());
    typeInto(await textBox(), "Walked home slowly.\n");
    await leave(user);
    await waitFor(() => expect(location.search).toBe(""));
    await waitFor(async () =>
      expect(await waiting()).toEqual([
        { kind: "edit", payload: expect.objectContaining({ body: "Walked home slowly.\n" }) },
      ]),
    );
    expect(screen.queryByRole("textbox", { name: copy.notes.editNote })).toBeNull();
  });
});

describe("what the edit page shows", () => {
  it("a recording has its player over the transcript, and its text can change with no text yet", async () => {
    vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:walk");
    vi.spyOn(URL, "revokeObjectURL").mockReturnValue(undefined);
    vi.stubGlobal("fetch", async (url: string) =>
      url.startsWith("/api/journal/audio")
        ? reply(200, { type: "audio/webm", audio: btoa("webm opus bytes") })
        : reply(404),
    );
    const spoken = { ...WALK, body: "", meta: { ...WALK.meta, audio: "journal/audio/walk.webm" } };
    await putNotes([spoken]);
    render(<NoteEdit note={spoken} />);
    expect(await screen.findByRole("button", { name: copy.voice.play })).toBeVisible();
    expect(screen.getAllByRole("heading").map((heading) => heading.textContent)).toEqual([
      "Walk",
      copy.notes.properties,
      copy.voice.recording,
      "Transcript",
    ]);
    typeInto(await textBox(), "We walked to the lake.");
    expect(screen.getByText(copy.notes.saveState.saving)).toBeVisible();
  });

  it("the facts of a person are off the page while it is open", async () => {
    const view = render(<NoteRead path={MIKA.path} />);
    expect(await screen.findByText(copy.notes.birthday)).toBeVisible();
    view.rerender(<NoteRead path={MIKA.path} editing />);
    expect(await textBox()).toHaveTextContent("Likes the early swim.");
    expect(screen.queryByText(copy.notes.birthday)).toBeNull();
  });
});
