import "fake-indexeddb/auto";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { addTodo } from "@/lib/flows/add/add-flow.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";
import { useInbox } from "@/hooks/use-inbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { queueJournal, registerWrites } from "@/lib/sync/writes.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

vi.mock("@/components/toast/toast-store.ts", () => ({ toast: vi.fn() }));

const todo = "Book the cottage for July";
const journal = { title: "Walk by the lake", text: "A calm walk by the lake.", date: "2026-11-05" };

interface Answer {
  saved: string;
  path: string;
}

function deferred() {
  const gate = { promise: Promise.resolve(), resolve: () => {} };
  gate.promise = new Promise<void>((resolve) => (gate.resolve = resolve));
  return gate;
}

function server(answer: (clientId: string) => Answer, listed = true) {
  const taken = new Map<string, { path: string; title: string }>();
  const gate = deferred();
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: { body?: string }) => {
      if (url === "/api/inbox" || url === "/api/journal") {
        const sent = JSON.parse(init?.body ?? "{}") as {
          client_id: string;
          text: string;
          title?: string;
        };
        await gate.promise;
        const made = answer(sent.client_id);
        if (made.saved !== "filed")
          taken.set(sent.client_id, { path: made.path, title: sent.title ?? sent.text });
        return Response.json({ ...made, client_id: sent.client_id });
      }
      if (url.startsWith("/api/groups"))
        return Response.json({ groups: [], helper: "off", older: 0 });
      const notes = listed
        ? [...taken].map(([id, n]) =>
            note(n.path, n.title, {
              title: n.title,
              type: n.path.startsWith("journal/") ? "Journal" : "Capture",
              modified: "2026-11-05T10:00:00Z",
              meta: { client_id: id, ...(n.path.startsWith("journal/") && { date: "2026-11-05" }) },
            }),
          )
        : [];
      return Response.json({ now: new Date().toISOString(), notes });
    }),
  );
  return { release: gate.resolve };
}

const counts: number[] = [];

function CountProbe() {
  counts.push(useInbox().count);
  return null;
}

function draw() {
  return render(
    <>
      <CountProbe />
      <InboxBanner />
      <InboxScreen />
    </>,
  );
}

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  counts.length = 0;
  vi.clearAllMocks();
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

describe("one Inbox state from add to saved", () => {
  it("counts a sent to-do once and never drops back while it saves", async () => {
    const { release } = server(() => ({ saved: "inbox", path: "inbox/2026-11-05-1000-book.md" }));
    draw();
    const adding = addTodo({ text: todo, tags: [], home: null });
    await screen.findByText(todo);
    release();
    await act(() => adding);
    await waitFor(() => expect(screen.queryByText(copy.common.syncing)).toBeNull());
    const afterAdd = counts.slice(counts.indexOf(1));
    expect([...new Set(afterAdd)]).toEqual([1]);
  });

  it("shows a journal entry in the Inbox, busy, before the server answers", async () => {
    const { release } = server(() => ({
      saved: "journal",
      path: "journal/2026-11-05-1000-walk.md",
    }));
    draw();
    const saving = saveFlow(() => queueJournal(journal), "Saved");
    const row = await screen.findByText(journal.title);
    expect(row.closest("[aria-busy]")).toHaveTextContent(copy.common.syncing);
    release();
    await act(() => saving);
  });

  it("keeps a sent journal entry busy as saving until the notes list it", async () => {
    const { release } = server(
      () => ({ saved: "journal", path: "journal/2026-11-05-1000-walk.md" }),
      false,
    );
    draw();
    release();
    await act(() => saveFlow(() => queueJournal(journal), "Saved"));
    const row = await screen.findByText(journal.title);
    expect(row.closest("[aria-busy]")).toHaveTextContent(copy.common.syncing);
  });

  it("a to-do with a tag and a day never shows in the Inbox and the toast names its place", async () => {
    const { release } = server(() => ({ saved: "filed", path: "areas/health.md" }));
    draw();
    release();
    await act(() => addTodo({ text: "tomorrow: Book the dentist #health", tags: [], home: null }));
    expect([counts.filter((n) => n > 0), vi.mocked(toast).mock.calls[0]?.[0]]).toEqual([
      [],
      copy.sort.addedTo("health"),
    ]);
  });
});
