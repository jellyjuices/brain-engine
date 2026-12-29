import "fake-indexeddb/auto";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi, type MockInstance } from "vitest";
import { copy } from "@/content/index.ts";
import { LOCAL, STORE } from "@/lib/storage/keys.ts";
import { fastPasswordKeys, note } from "../../helpers.ts";
import { FakeWorker, GOOD_CODE, PASSWORD } from "./fake-worker.ts";
import { comeBackAfterApproval } from "./wait-for-approval.ts";

vi.mock("@/shell/app.tsx", () => ({ mountApp: () => () => {} }));

const words = copy.pairing;
const user = userEvent.setup({ delay: null });
let worker: FakeWorker;
let heard: MockInstance<typeof window.addEventListener>;

async function openAppAt(address: string) {
  document.body.innerHTML = '<div id="app"></div>';
  history.replaceState(null, "", address);
  vi.resetModules();
  await import("@/main.ts");
}
async function finish(password: string) {
  await user.type(await screen.findByLabelText(words.password), password);
  await user.click(screen.getByRole("button", { name: /^Link / }));
}
async function link(password = PASSWORD) {
  await openAppAt(`/pair#${GOOD_CODE}`);
  await comeBackAfterApproval();
  await finish(password);
  await screen.findByText(words.doneTitle("Laptop"));
}
async function keep({ changes }: { changes: number }) {
  const { putNotes } = await import("@/lib/storage/store.ts");
  const { enqueue } = await import("@/lib/sync/outbox.ts");
  await putNotes([note("areas/garden.md", "- 2026-11-01 · Plant the beans.\n")]);
  await Promise.all(
    Array.from({ length: changes }, () => enqueue("add", { text: "Buy bean seeds" })),
  );
}
async function deleteThisDevice() {
  worker.deleteDevice();
  await (await import("@/lib/sync/api.ts")).api("/api/changes");
  await screen.findByText(words.gone.title);
}
async function stored() {
  const { runStore } = await import("@/lib/storage/db.ts");
  async function count(name: (typeof STORE)[keyof typeof STORE]) {
    return runStore(name, "readonly", (store) => store.count());
  }
  return { notes: await count(STORE.notes), changes: await count(STORE.outbox) };
}

beforeAll(async () => {
  vi.stubEnv("SHOW_LOCK", "true");
  await import("@/screens/link/link-screen.tsx");
  await import("@/screens/lock/mount-lock.tsx");
}, 30_000);

beforeEach(async () => {
  fastPasswordKeys();
  heard = vi.spyOn(window, "addEventListener");
  sessionStorage.clear();
  localStorage.clear();
  await (await import("@/lib/lock/vault.ts")).resetVault();
  worker = new FakeWorker();
  vi.stubGlobal("fetch", worker.fetch);
});
afterEach(() => {
  heard.mock.calls.forEach(([type, listener]) => window.removeEventListener(type, listener));
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

it.each([0, 1])(
  "a deleted device with %i changes to sync keeps them and no note",
  async (changes) => {
    await link();
    await keep({ changes });
    await deleteThisDevice();
    await waitFor(async () => expect(await stored()).toEqual({ notes: 0, changes }));
  },
);

it("a deleted device still says so when the app opens again", async () => {
  await link();
  await deleteThisDevice();
  await openAppAt("/");
  expect(await screen.findByText(words.gone.title)).toBeVisible();
});

it("a new link with the same password opens the changes that wait", async () => {
  await link();
  await keep({ changes: 1 });
  await deleteThisDevice();
  await link();
  const { list } = await import("@/lib/sync/outbox.ts");
  expect((await list()).map((item) => item.payload)).toEqual([{ text: "Buy bean seeds" }]);
});

it("a new link with a changed password clears the changes and says so", async () => {
  await link();
  await keep({ changes: 1 });
  await deleteThisDevice();
  worker.password = "cedar lake 77";
  await link("cedar lake 77");
  const { takeNotice } = await import("@/lib/lock/notice.ts");
  expect([await stored(), takeNotice()]).toEqual([
    { notes: 0, changes: 0 },
    copy.lock.passwordChanged,
  ]);
});

it("a device that got its key from another browser is cleared when it is deleted", async () => {
  worker.linked = true;
  await openAppAt("/");
  await user.type(await screen.findByLabelText(copy.lock.password), PASSWORD);
  await user.click(screen.getByRole("button", { name: copy.lock.unlock }));
  await waitFor(() => expect(localStorage.getItem(LOCAL.deviceLink)).toBe("linked"));
  await keep({ changes: 0 });
  await deleteThisDevice();
  await waitFor(async () => expect(await stored()).toEqual({ notes: 0, changes: 0 }));
});

it("a device that was never linked keeps its notes when a code is first asked for", async () => {
  worker.pairing = false;
  await openAppAt("/");
  await user.type(await screen.findByLabelText(copy.lock.password), PASSWORD);
  await user.click(screen.getByRole("button", { name: copy.lock.unlock }));
  await waitFor(() => expect(worker.calls).toContain("GET /api/devices"));
  await keep({ changes: 0 });
  worker.pairing = true;
  await (await import("@/lib/sync/api.ts")).api("/api/changes");
  await screen.findByRole("textbox", { name: words.codeLabel });
  expect(await stored()).toEqual({ notes: 1, changes: 0 });
});
