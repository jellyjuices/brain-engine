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

beforeEach(emptyOutbox);
