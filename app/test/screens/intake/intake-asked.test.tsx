import "fake-indexeddb/auto";
import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { routeSnapshot } from "@/lib/platform/router.ts";
import { clearStore, getNote, putNotes } from "@/lib/storage/store.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { IntakeScreen } from "@/screens/intake/intake.tsx";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const PATH = "topics/sleep.md";
const QUESTION = "Should I see a sleep doctor?";
const OPEN = `- 2026-12-10 · open · ${QUESTION}`;
const BODY = `# Notes\n\n${OPEN}\n`;
const ANSWERED = `# Notes\n\n- 2026-12-10 · done 2026-12-13 · ${QUESTION}\n- 2026-12-13 · Yes, in the spring.\n  Ask Sam for a name.\n`;

beforeAll(unlockTestVault);

function serve(mode: "online" | "offline" | "refused") {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) => {
      if (mode === "offline" || url.startsWith("/api/notes")) throw new TypeError(`offline ${url}`);
      if (mode === "refused" && url === "/api/note-entry")
        return new Response(JSON.stringify({ error: "No." }), { status: 400 });
      return new Response(JSON.stringify({ undo_id: "u1" }));
    }),
  );
}

function posted(path: string) {
  const calls = (fetch as unknown as ReturnType<typeof vi.fn>).mock.calls as [
    string,
    RequestInit,
  ][];
  return calls.filter(([p]) => p === path).map(([, init]) => JSON.parse(String(init.body)));
}

async function open(body = BODY, line = OPEN) {
  await putNotes([note(PATH, body, { title: "Sleep", type: "Topic" })]);
  history.replaceState({ depth: 0 }, "", `/note/${PATH}`);
  history.pushState({ depth: 1 }, "", `/intake?${new URLSearchParams({ about: PATH, line })}`);
  render(
    <>
      <IntakeScreen />
      <Toasts />
    </>,
  );
  return userEvent.setup({ delay: null });
}

async function typeAnswer(user: ReturnType<typeof userEvent.setup>) {
  await user.type(
    await screen.findByLabelText(copy.intake.answer),
    "Yes, in the spring.{Enter}Ask Sam for a name.",
  );
  await user.click(screen.getByRole("button", { name: copy.intake.next }));
}

async function bodyNow() {
  return (await getNote(PATH))?.body;
}

beforeEach(async () => {
  vi.useFakeTimers({ toFake: ["Date"] });
  vi.setSystemTime(new Date("2026-12-13T10:00:00"));
  localStorage.clear();
  resetChanges();
  resetSyncState();
  registerWrites();
  await clearStore();
});

afterEach(() => {
  vi.useRealTimers();
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

describe("Answer in intake", () => {
  it("shows the subject and the question, and asks the home server for no question", async () => {
    serve("online");
    await open();
    expect(await screen.findByText(copy.line.openFrom("Sleep"))).toBeVisible();
    expect(screen.getByText(QUESTION)).toBeVisible();
    expect(posted("/api/note-entry")).toEqual([]);
    expect(fetch).not.toHaveBeenCalledWith("/api/intake/next", expect.anything());
  });

  it.each([copy.intake.later, copy.common.back])(
    "%s returns to the subject and the question stays open",
    async (name) => {
      serve("online");
      const user = await open();
      await user.type(await screen.findByLabelText(copy.intake.answer), "Not yet");
      await user.click(screen.getByRole("button", { name }));
      await waitFor(() => expect(routeSnapshot().name).toBe("note"));
      expect(await bodyNow()).toBe(BODY);
      expect(posted("/api/note-entry")).toEqual([]);
    },
  );

  it("Next adds the answer, closes the question, and returns to the subject", async () => {
    serve("online");
    const user = await open();
    await typeAnswer(user);
    await waitFor(() => expect(routeSnapshot().name).toBe("note"));
    expect(posted("/api/note-entry")).toEqual([
      {
        path: PATH,
        text: "Yes, in the spring.\nAsk Sam for a name.",
        date: "2026-12-13",
        closes: OPEN,
        client_id: expect.any(String),
      },
    ]);
    expect(toastSnapshot()[0]?.message).toBe(copy.sort.addedTo("Sleep"));
    expect(toastSnapshot()[0]?.actions?.map((a) => a.label)).toContain(copy.common.undo);
  });

  it("with no network it saves on this device, and Undo puts the question back", async () => {
    serve("offline");
    const user = await open();
    await typeAnswer(user);
    await waitFor(() => expect(routeSnapshot().name).toBe("note"));
    expect(await bodyNow()).toBe(ANSWERED);
    fireEvent.click(await screen.findByRole("button", { name: new RegExp(copy.common.undo) }));
    await waitFor(async () => expect(await bodyNow()).toBe(BODY));
  });

  it("adds the answer and closes nothing when the line is gone", async () => {
    serve("offline");
    const user = await open("# Notes\n\n- 2026-12-01 · Slept well\n");
    await typeAnswer(user);
    await waitFor(() => expect(routeSnapshot().name).toBe("note"));
    expect(await bodyNow()).toBe(
      "# Notes\n\n- 2026-12-01 · Slept well\n- 2026-12-13 · Yes, in the spring.\n  Ask Sam for a name.\n",
    );
  });

  it("keeps the words and the question when the home server refuses", async () => {
    serve("refused");
    const user = await open();
    await typeAnswer(user);
    await waitFor(() => expect(toastSnapshot()[0]?.tone).toBe("error"));
    await waitFor(async () => expect(await bodyNow()).toBe(BODY));
    expect(routeSnapshot().name).toBe("intake");
    expect(screen.getByLabelText(copy.intake.answer)).toHaveValue(
      "Yes, in the spring.\nAsk Sam for a name.",
    );
  });

  it("opens the care screen in place of intake when the answer needs care", async () => {
    serve("online");
    const user = await open();
    await user.type(await screen.findByLabelText(copy.intake.answer), "I want to kill myself");
    await user.click(screen.getByRole("button", { name: copy.intake.next }));
    await waitFor(() => expect(routeSnapshot().name).toBe("care"));
  });
});
