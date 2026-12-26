import "fake-indexeddb/auto";
import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { getConflict } from "@/lib/sync/conflict.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { NoteConflict } from "@/screens/note/note-conflict.tsx";
import { NoteEdit } from "@/screens/note/note-edit.tsx";
import { note, unlockTestVault } from "../../helpers.ts";
import { editableText } from "@/lib/platform/editable.ts";
import { typeInto } from "../../live-box.ts";
import { reply } from "../../shell/shell-setup.tsx";

const SHED = note("projects/garden-shed.md", "Cedar lasts.", {
  title: "Garden shed",
  type: "Project",
  tags: ["garden"],
});
const ENERGY = note("me/energy.md", "Mornings are best.", {
  title: "Energy",
  type: "Lens",
  tags: ["intake"],
});

interface Sent {
  body: string;
  base: string;
  tags?: string[];
}

let puts: Sent[];

function land(sent: Sent) {
  return reply(200, { ...SHED, ...sent, hash: `sha-${puts.length}` });
}

function serve(answer: (sent: Sent) => Response | Promise<Response>) {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (_url: string, init?: RequestInit) => {
      if (init?.method !== "PUT") return reply(404, { error: "No" });
      const sent = JSON.parse(String(init.body)) as Sent;
      puts.push(sent);
      return answer(sent);
    }),
  );
}

async function queued() {
  return (await list()).map((item) => {
    const { path, body, tags } = item.payload as Sent & { path: string };
    return { path, body, tags };
  });
}

async function open(opened: StoredNote) {
  const view = render(<NoteEdit note={opened} />);
  const box = await screen.findByRole("textbox", { name: copy.notes.editNote });
  return { view, box };
}

async function tapUndo() {
  await vi.waitFor(() => expect(toastSnapshot()).toHaveLength(1));
  toastSnapshot()[0]
    ?.actions.find((action) => action.label === copy.common.undo)
    ?.onClick();
}

beforeAll(unlockTestVault);
beforeEach(async () => {
  puts = [];
  await clearStore();
  clearToasts();
  resetSyncState();
  registerWrites();
  await Promise.all((await list()).map((item) => remove(item.id)));
  await putNotes([SHED, ENERGY]);
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});

describe("frontmatter tags in the note editor", () => {
  it("a save moves the tag into the text, and Undo puts back the text and the tag", async () => {
    serve(land);
    const { view, box } = await open(SHED);
    expect(editableText(box)).toBe("Cedar lasts.\n\n#garden\n");
    typeInto(box, "Cedar lasts longer.\n\n#garden\n");
    view.unmount();
    await tapUndo();
    await vi.waitFor(() => expect(puts).toHaveLength(2));
    expect(puts.map(({ body, tags }) => ({ body, tags }))).toEqual([
      { body: "Cedar lasts longer.\n\n#garden\n", tags: [] },
      { body: SHED.body, tags: ["garden"] },
    ]);
  });

  it("a note closed with no change sends nothing, and a note in Me keeps intake", async () => {
    serve(() => Promise.reject(new TypeError("offline")));
    (await open(SHED)).view.unmount();
    const { view, box } = await open(ENERGY);
    expect(editableText(box)).toBe(ENERGY.body);
    typeInto(box, "Mornings are best. #health");
    view.unmount();
    await vi.waitFor(async () => expect(await queued()).toHaveLength(1));
    expect(await queued()).toEqual([
      { path: ENERGY.path, body: "Mornings are best. #health", tags: ["intake"] },
    ]);
  });

  it("Undo of an offline save puts back the text and the tag on this device", async () => {
    serve(() => Promise.reject(new TypeError("offline")));
    const { view, box } = await open(SHED);
    typeInto(box, "Cedar lasts longer.\n\n#garden\n");
    view.unmount();
    await vi.waitFor(async () =>
      expect(await getNote(SHED.path)).toMatchObject({
        body: "Cedar lasts longer.\n\n#garden\n",
        tags: [],
      }),
    );
    await tapUndo();
    await vi.waitFor(async () =>
      expect(await getNote(SHED.path)).toMatchObject({ body: SHED.body, tags: ["garden"] }),
    );
  });

  it("Keep your version after a conflict sends the tag in the text and takes no tag away", async () => {
    const user = userEvent.setup({ delay: null });
    const other = { ...SHED, body: "Pine lasts.", hash: "sha-other" };
    serve(() => reply(409, { error: "Changed", current: other }));
    const { view, box } = await open(SHED);
    typeInto(box, "Cedar lasts longer.\n\n#garden\n");
    view.unmount();
    await vi.waitFor(async () => expect(await getConflict(SHED.path)).toBeDefined());
    serve(land);
    render(<NoteConflict note={SHED} conflict={(await getConflict(SHED.path))!} />);
    await user.click(screen.getByRole("button", { name: copy.notes.keepYours }));
    await vi.waitFor(() => expect(puts).toHaveLength(2));
    expect(puts[1]).toEqual({ body: "Cedar lasts longer.\n\n#garden\n", base: "sha-other" });
  });
});
