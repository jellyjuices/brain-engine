import "fake-indexeddb/auto";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { queueDraft, registerDraftWrites } from "@/lib/sync/draft-writes.ts";
import { flush, list } from "@/lib/sync/outbox.ts";
import { unlockTestVault } from "../../helpers.ts";

interface Sent {
  method: string;
  path: string;
  body: unknown;
}

function fakeServer(status = 200) {
  const sent: Sent[] = [];
  vi.stubGlobal(
    "fetch",
    vi.fn(async (path: string, init: RequestInit) => {
      sent.push({
        method: init.method ?? "GET",
        path,
        body: typeof init.body === "string" ? JSON.parse(init.body) : undefined,
      });
      return new Response("{}", { status, headers: { "Content-Type": "application/json" } });
    }),
  );
  return sent;
}

beforeAll(async () => {
  await unlockTestVault();
  registerDraftWrites();
});
afterEach(() => vi.unstubAllGlobals());

const NOTE = { text: "Send Northwind the new quote by Friday", tags: [] };

describe("a draft kept offline", () => {
  it("sends only the latest text once the signal is back", async () => {
    await queueDraft("add-todo", { text: "Send Northwind", tags: [] });
    await queueDraft("add-todo", { text: "Send Northwind the new", tags: [] });
    await queueDraft("add-todo", NOTE);
    const sent = fakeServer();
    await flush();
    expect(sent).toEqual([
      { method: "POST", path: "/api/drafts", body: { id: "add-todo", kind: "add", data: NOTE } },
    ]);
    expect(await list()).toEqual([]);
  });

  it("sends a delete, and no save, when the add saved while offline", async () => {
    await queueDraft("add-journal", { text: "Slept badly", tags: [] });
    await queueDraft("add-journal", null);
    const sent = fakeServer();
    await flush();
    expect(sent).toEqual([{ method: "DELETE", path: "/api/drafts/add-journal", body: undefined }]);
  });

  it("stays queued while the home server cannot be reached", async () => {
    await queueDraft("add-todo", NOTE);
    await flush();
    expect((await list()).map((i) => i.kind)).toEqual(["draft-save"]);
  });

  it("is let go quietly when the home server refuses it for good", async () => {
    await queueDraft("add-todo", NOTE);
    fakeServer(413);
    const result = await flush();
    expect([result.dropped, await list()]).toEqual([[], []]);
  });
});
