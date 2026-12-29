import "fake-indexeddb/auto";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent, { type UserEvent } from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { copy } from "@/content/index.ts";
import { ENTRY_DRAFT } from "@/lib/flows/notes/new-entry-flow.ts";
import { go } from "@/lib/platform/router.ts";
import { DRAFT_MS, readDraft, storeDraft } from "@/lib/storage/drafts.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import {
  endEditTest,
  pickRow,
  serve,
  startEditTest,
  titleBox,
  toasts,
  waiting,
} from "../../edit-sheet-setup.ts";
import { note, NOW, unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const MIKA = note("people/mika-laine.md", "", { title: "Mika Laine", type: "Person" });
const ENTRY = {
  title: "Walk with Mika",
  text: "A slow, good Sunday.\n\nWe saw a heron.",
  date: "2026-11-02",
  about: MIKA.path,
};
const DRAFT = { title: "Half", text: "Half a", date: "2026-11-01", about: null };

beforeAll(unlockTestVault);
beforeEach(async () => {
  await startEditTest([MIKA]);
  go("/journal");
});
afterEach(endEditTest);

function textBox() {
  return screen.findByRole("textbox", { name: copy.notes.editNote });
}

async function open() {
  const view = render(<ScreenHost />);
  await textBox();
  return { view, user: userEvent.setup({ delay: null }) };
}

async function typeTitle(title: string) {
  typeInto(await titleBox(), title);
}

async function writeAll(user: UserEvent) {
  await typeTitle(ENTRY.title);
  typeInto(await textBox(), "A slow, good Sunday.");
  await pickRow(user, /When$/, /November 2, 2026/);
  await pickRow(user, /Linked to/, /Mika Laine/);
  await waitFor(() => expect(screen.queryByRole("dialog")).toBeNull());
  const file = new File(["We saw a heron."], "heron.txt", { type: "text/plain" });
  await user.upload(screen.getByLabelText(copy.common.pickFromDevice), file);
  await waitFor(async () => expect(await textBox()).toHaveTextContent("We saw a heron."));
}

describe("a new journal entry", () => {
  it("Done sends the title, text, date, link and file in one entry", async () => {
    const sent = serve([MIKA]);
    const { user } = await open();
    await writeAll(user);
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    await waitFor(() => expect(toasts()).toEqual([copy.toast.journalSaved("Nov 2")]));
    expect(sent).toEqual([
      { url: "/api/journal", body: { ...ENTRY, client_id: expect.any(String) } },
    ]);
    expect(await readDraft(ENTRY_DRAFT)).toBeNull();
  });

  it("goes out when the app goes to the background, and the page is empty again", async () => {
    await open();
    typeInto(await textBox(), "A slow, good Sunday.");
    vi.spyOn(document, "visibilityState", "get").mockReturnValue("hidden");
    document.dispatchEvent(new Event("visibilitychange"));
    vi.restoreAllMocks();
    await waitFor(async () => expect(await textBox()).toBeEmptyDOMElement());
    await waitFor(async () =>
      expect(await waiting()).toEqual([
        { kind: "journal", payload: { title: "", text: "A slow, good Sunday.", date: NOW } },
      ]),
    );
  });

  it("a draft is there after a restart, and goes out when the owner leaves", async () => {
    await storeDraft(ENTRY_DRAFT, DRAFT);
    const { view } = await open();
    expect(await titleBox()).toHaveTextContent(DRAFT.title);
    expect(await textBox()).toHaveTextContent(DRAFT.text);
    view.unmount();
    const { title, text, date } = DRAFT;
    await waitFor(async () =>
      expect(await waiting()).toEqual([{ kind: "journal", payload: { title, text, date } }]),
    );
  });

  it("a title is kept on this device while the owner still types it", async () => {
    await open();
    const box = await titleBox();
    vi.useFakeTimers({ toFake: ["setTimeout", "clearTimeout"] });
    typeInto(box, "Walk");
    await vi.advanceTimersByTimeAsync(DRAFT_MS);
    vi.useRealTimers();
    await vi.waitFor(async () =>
      expect(await readDraft(ENTRY_DRAFT)).toMatchObject({ title: "Walk", text: "" }),
    );
  });

  it("an empty page sends nothing", async () => {
    const { view } = await open();
    view.unmount();
    const next = await open();
    typeInto(await textBox(), "The second page.");
    next.view.unmount();
    await waitFor(async () =>
      expect(await waiting()).toEqual([
        { kind: "journal", payload: { title: "", text: "The second page.", date: NOW } },
      ]),
    );
  });
});
