import "@testing-library/jest-dom/vitest";
import { beforeEach } from "vitest";

function offline(): Promise<Response> {
  return Promise.reject(new TypeError("offline"));
}

globalThis.fetch = offline;

async function emptyOutbox() {
  if (!("indexedDB" in globalThis)) return;
  const { run, changed } = await import("@/lib/sync/outbox-db.ts");
  await run("readwrite", (s) => s.clear());
  changed();
}

async function forgetAddDrafts() {
  if (!("indexedDB" in globalThis)) return;
  const { runStore } = await import("@/lib/storage/db.ts");
  const { STORE, META } = await import("@/lib/storage/keys.ts");
  const from = `${META.draft}add-`;
  await runStore(
    STORE.meta,
    "readwrite",
    (s) => void s.delete(IDBKeyRange.bound(from, `${from}￿`)),
  );
}

beforeEach(emptyOutbox);
beforeEach(forgetAddDrafts);
