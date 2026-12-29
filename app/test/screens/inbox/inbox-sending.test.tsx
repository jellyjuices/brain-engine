import "fake-indexeddb/auto";
import { act, cleanup, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { InboxScreen } from "@/screens/inbox/inbox.tsx";
import { InboxBanner } from "@/shell/inbox-banner/inbox-banner.tsx";
import { addTodo } from "@/lib/flows/add/add-flow.ts";
import { list } from "@/lib/sync/outbox.ts";
import { resetSyncState, syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const text = "Book the cottage for July";
const second = "Renew the passport";

type InboxMode = "ok" | "offline" | "refused" | "slow";

function stored(clientId: string, body: string, slug: string) {
  return note(`inbox/2026-11-05-${slug}.md`, body, {
    title: body,
    modified: "2026-11-05T10:00:00Z",
    meta: { client_id: clientId },
  });
}

function deferred() {
  const gate = { promise: Promise.resolve(), resolve: () => {} };
  gate.promise = new Promise<void>((resolve) => (gate.resolve = resolve));
  return gate;
}

function server(opts: { inbox: InboxMode; notes: "ok" | "hang" }) {
  const taken = new Map<string, string>();
  const gate = deferred();
  let slowUsed = false;
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string, init?: { body?: string }) => {
      if (opts.inbox === "offline") throw new TypeError("offline");
      if (url === "/api/inbox") {
        if (opts.inbox === "refused") return Response.json({ error: "no" }, { status: 400 });
        const sent = JSON.parse(init?.body ?? "{}") as { client_id: string; text: string };
        if (opts.inbox === "slow" && !slowUsed) {
          slowUsed = true;
          await gate.promise;
        }
        taken.set(sent.client_id, sent.text);
        return Response.json({ saved: true });
      }
      if (opts.notes === "hang") return new Promise(() => {});
      const notes = [...taken].map(([id, body]) => stored(id, body, body.slice(0, 4)));
      return Response.json({ now: new Date().toISOString(), notes });
    }),
  );
  return { release: gate.resolve };
}

function draw() {
  return render(
    <>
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
  resetSyncState();
  await clearStore();
});

afterEach(() => {
  cleanup();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function send(body = text) {
  await act(async () => {
    await addTodo({ text: body, tags: [], home: null });
  });
}

describe("a sent to-do in Inbox", () => {
  it("shows at once as sending and counts in the banner while the server has not answered", async () => {
    const { release } = server({ inbox: "slow", notes: "hang" });
    draw();
    const adding = addTodo({ text, tags: [], home: null });
    const row = await screen.findByText(text);
    expect(row.closest("[aria-busy]")).toHaveTextContent(copy.common.syncing);
    expect(screen.getByRole("status")).toHaveTextContent(copy.nav.toSort(1));
    release();
    await adding;
  });

  it("becomes the one real row once the server has it", async () => {
    server({ inbox: "ok", notes: "ok" });
    draw();
    await send();
    await waitFor(() => expect(screen.queryByText(copy.common.syncing)).toBeNull());
    expect(screen.getAllByText(text)).toHaveLength(1);
    expect(screen.getByRole("status")).toHaveTextContent(copy.nav.toSort(1));
  });

  it("offline, waits with its own words and survives a reopened app", async () => {
    server({ inbox: "offline", notes: "ok" });
    draw();
    await send(second);
    expect(await screen.findByText(copy.common.offlineSyncing)).toBeVisible();
    cleanup();
    draw();
    expect(await screen.findByText(copy.common.offlineSyncing)).toBeVisible();
    expect(screen.getByText(second)).toBeVisible();
    expect(await list()).toHaveLength(1);
  });

  it("when the signal comes back the waiting row sends and becomes the real row", async () => {
    server({ inbox: "offline", notes: "ok" });
    draw();
    await send();
    await screen.findByText(copy.common.offlineSyncing);
    server({ inbox: "ok", notes: "ok" });
    await act(async () => {
      await syncNow();
    });
    await waitFor(() => expect(screen.queryByText(copy.common.offlineSyncing)).toBeNull());
    expect(screen.getAllByText(text)).toHaveLength(1);
    expect(await list()).toHaveLength(0);
  });

  it("after the server took it, a row not yet listed stays busy as saving", async () => {
    server({ inbox: "ok", notes: "hang" });
    draw();
    await send();
    expect(await list()).toHaveLength(0);
    const row = await screen.findByText(text);
    expect(row.closest("[aria-busy]")).toHaveTextContent(copy.common.syncing);
    expect(screen.queryByText(copy.common.offlineSyncing)).toBeNull();
    expect(screen.getByRole("status")).toHaveTextContent(copy.nav.toSort(1));
  });

  it("a refused add leaves Inbox, stays on the device and no sending label stays", async () => {
    server({ inbox: "refused", notes: "ok" });
    draw();
    await send();
    await waitFor(() => expect(screen.queryByText(copy.common.syncing)).toBeNull());
    expect(screen.queryByText(text)).toBeNull();
    expect(screen.queryByRole("status")).toBeNull();
    expect((await list()).map((i) => i.refused)).toEqual([400]);
  });

  it("an add made while another is sending still gets sent", async () => {
    const { release } = server({ inbox: "slow", notes: "ok" });
    draw();
    const first = addTodo({ text, tags: [], home: null });
    await screen.findByText(text);
    const next = addTodo({ text: second, tags: [], home: null });
    await screen.findByText(second);
    release();
    await Promise.all([first, next]);
    await waitFor(() => expect(screen.queryByText(copy.common.syncing)).toBeNull());
    expect([screen.getAllByText(text).length, screen.getAllByText(second).length]).toEqual([1, 1]);
    expect(await list()).toHaveLength(0);
  });
});
