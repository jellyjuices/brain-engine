import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { TodosScreen } from "@/screens/todos/todos.tsx";
import { UnsyncedScreen } from "@/screens/unsynced/unsynced.tsx";
import { count, flush, list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { queueEdit } from "@/lib/sync/edit-send.ts";
import { queueInbox, registerWrites } from "@/lib/sync/writes.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { copy } from "@/content/index.ts";
import { note, unlockTestVault } from "../../helpers.ts";

const text = "Book the cottage for July";
const path = "projects/garden-shed.md";
const mine = "# Notes\n\n- 2026-11-05 · Ask about the cottage dates\n";

type Reply = (url: string, init?: { method?: string; body?: string }) => Response | null;

function server(reply: Reply) {
  const fetchMock = vi.fn(async (url: string, init?: { method?: string; body?: string }) => {
    const answer = reply(url, init);
    if (!answer) throw new TypeError("offline");
    return answer;
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function refuse(): Response {
  return Response.json({ error: "no" }, { status: 400 });
}

function calls(fetchMock: ReturnType<typeof server>, url: string) {
  return fetchMock.mock.calls.filter(([u]) => u === url);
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
  clearToasts();
  vi.stubGlobal("fetch", () => Promise.reject(new TypeError("offline")));
});

async function refusedAdd() {
  server(refuse);
  await queueInbox(text);
  await flush();
}

function draw() {
  render(
    <>
      <UnsyncedScreen />
      <Toasts />
    </>,
  );
}

describe("a change the server refuses", () => {
  it("stays on the device after the refusal", async () => {
    await refusedAdd();
    expect((await list()).map((i) => [i.kind, i.refused])).toEqual([["inbox", 400]]);
    expect(await count()).toBe(1);
  });

  it("shows on To-dos as Unable to sync 1 note, before the to sort banner", async () => {
    await putNotes([note("inbox/2026-11-05-ask.md", "Ask Chantal about the dates")]);
    await refusedAdd();
    render(<TodosScreen />);
    await screen.findByText(copy.nav.toSort(1));
    await waitFor(() =>
      expect(screen.getAllByRole("status").map((el) => el.textContent)).toEqual([
        `Unable to sync 1 note${copy.sync.view}`,
        expect.stringContaining(copy.nav.toSort(1)),
      ]),
    );
  });

  it("counts 3 refused changes as 3 notes, with the number set apart", async () => {
    await refusedAdd();
    await refusedAdd();
    await refusedAdd();

    render(<TodosScreen />);

    await waitFor(() =>
      expect(screen.getByRole("status")).toHaveTextContent("Unable to sync 3 notes"),
    );
    expect(screen.getByText("3")).toHaveClass(/count/);
  });

  it("looks like an alert, and the to sort banner does not", async () => {
    await putNotes([note("inbox/2026-11-05-ask.md", "Ask Chantal about the dates")]);
    await refusedAdd();
    render(<TodosScreen />);
    await waitFor(() => expect(screen.getAllByRole("status")).toHaveLength(2));
    const [refused, toSort] = screen.getAllByRole("status");
    expect(refused).toHaveClass(/alert/);
    expect(toSort).not.toHaveClass(/alert/);
  });

  it("explains the page under its title", async () => {
    draw();
    const title = await screen.findByRole("heading", { name: copy.sync.unableTitle });
    const hint = screen.getByText(copy.sync.unableHint);
    expect(title.compareDocumentPosition(hint)).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
  });

  it("lists in owner words what it was", async () => {
    await refusedAdd();
    draw();
    const row = await screen.findByRole("button", { name: new RegExp(text) });
    expect(within(row).getByText("Add")).toBeVisible();
  });

  it("Delete asks first, and Keep it leaves the change in the list", async () => {
    const user = userEvent.setup({ delay: null });
    await refusedAdd();
    draw();
    await user.click(await screen.findByRole("button", { name: new RegExp(text) }));
    await user.click(await screen.findByRole("button", { name: copy.sync.delete }));
    await user.click(await screen.findByRole("button", { name: copy.sync.keep }));
    expect(await count()).toBe(1);
  });

  it("Delete after the question removes the change", async () => {
    const user = userEvent.setup({ delay: null });
    await refusedAdd();
    draw();
    await user.click(await screen.findByRole("button", { name: new RegExp(text) }));
    await user.click(await screen.findByRole("button", { name: copy.sync.delete }));
    await user.click(await screen.findByRole("button", { name: copy.sync.delete }));
    await waitFor(() => expect(screen.getByText(copy.sync.none)).toBeVisible());
    expect(await count()).toBe(0);
  });

  it("Try again sends it again and it leaves the list", async () => {
    const user = userEvent.setup({ delay: null });
    await refusedAdd();
    const fetchMock = server(() => Response.json({ saved: true }));
    draw();
    await user.click(await screen.findByRole("button", { name: new RegExp(text) }));
    await user.click(await screen.findByRole("button", { name: copy.sync.tryAgain }));
    await waitFor(async () => {
      expect(await count()).toBe(0);
      expect(calls(fetchMock, "/api/inbox")).toHaveLength(1);
    });
    expect(screen.getByText(copy.sync.none)).toBeVisible();
  });

  it("Force push sends the device's version to the force push route", async () => {
    const user = userEvent.setup({ delay: null });
    server(refuse);
    await queueEdit(path, mine, "base-hash");
    await flush();
    const fetchMock = server((url) =>
      url === "/api/force-push"
        ? Response.json({ path, title: "Garden shed", body: mine, meta: {} })
        : null,
    );
    draw();
    await user.click(await screen.findByRole("button", { name: /Garden shed/ }));
    await user.click(await screen.findByRole("button", { name: copy.sync.forcePush }));
    await waitFor(() => expect(calls(fetchMock, "/api/force-push")).toHaveLength(1));
    expect(JSON.parse(calls(fetchMock, "/api/force-push")[0]![1]!.body!)).toEqual({
      path,
      body: mine,
    });
    await waitFor(() => expect(screen.getByText(copy.sync.none)).toBeVisible());
  });

  it("an add has no Force push, only Delete and Try again", async () => {
    const user = userEvent.setup({ delay: null });
    await refusedAdd();
    draw();
    await user.click(await screen.findByRole("button", { name: new RegExp(text) }));
    await screen.findByRole("button", { name: copy.sync.tryAgain });
    expect(screen.queryByRole("button", { name: copy.sync.forcePush })).toBeNull();
  });
});
