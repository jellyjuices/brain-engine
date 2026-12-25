import "@testing-library/jest-dom/vitest";
import { cleanup, configure } from "@testing-library/react";
import { afterEach, beforeEach, vi } from "vitest";

configure({ asyncUtilTimeout: 4000 });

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

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});
