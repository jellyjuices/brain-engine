import "fake-indexeddb/auto";
import { act, cleanup, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { isDeletedDevice } from "@/lib/lock/device-link.ts";
import { linkStep, setLinkStep } from "@/lib/lock/link-state.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { runStore } from "@/lib/storage/db.ts";
import { STORE } from "@/lib/storage/keys.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { enqueue, list } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { LINK_POLL_MS } from "@/screens/settings/devices/use-devices.ts";
import { note, tapWhenReady, unlockTestVault } from "../../helpers.ts";
import { DEVICES_NOW, FakeDevices, LAPTOP, PHONE, stored } from "./devices-fake.ts";
import { renderSettings } from "./render-settings.tsx";

const words = copy.devices;
const LIST = "/settings/devices";
const user = userEvent.setup({ delay: null });

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});

beforeEach(async () => {
  localStorage.clear();
  setLinkStep(null);
  resetSyncState();
  await clearStore();
  await runStore(STORE.outbox, "readwrite", (store) => store.clear());
  vi.useFakeTimers({ toFake: ["Date"], now: DEVICES_NOW });
});

afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  document.body.removeAttribute("style");
  document.head.querySelector('meta[name="brain-local"]')?.remove();
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

function onHomeServer() {
  const mark = document.createElement("meta");
  mark.name = "brain-local";
  document.head.append(mark);
}

async function rows() {
  const devices = await screen.findByRole("list", { name: words.title });
  return within(devices)
    .getAllByRole("listitem")
    .map((row) => row.textContent);
}

function messages() {
  return toastSnapshot().map((toast) => toast.message);
}

async function deleteNow(name: string, body: string) {
  await user.click(await screen.findByRole("button", { name: words.delete(name) }));
  expect(await screen.findByText(body)).toBeInTheDocument();
  const sheet = screen.getByRole("dialog");
  await waitFor(() => expect(sheet).toHaveStyle({ pointerEvents: "auto" }));
  await user.click(within(sheet).getByRole("button", { name: words.delete(name) }));
}

async function nextPoll() {
  await act(() => vi.advanceTimersByTimeAsync(LINK_POLL_MS));
}

it("the list shows this device first, then the others with the day they were last seen", async () => {
  new FakeDevices();
  renderSettings(LIST);
  expect(await rows()).toEqual([
    `${PHONE.name}${words.thisDevice}`,
    `${LAPTOP.name}${words.lastSeen("yesterday")}`,
    `${words.add}${words.addHint}`,
  ]);
});

it("the home server lists each device, and none as this device", async () => {
  onHomeServer();
  new FakeDevices([LAPTOP]);
  renderSettings(LIST);
  expect(await rows()).toEqual([
    `${LAPTOP.name}${words.lastSeen("yesterday")}`,
    `${words.add}${words.addHint}`,
  ]);
});

it("a brain that is not online has no Devices row and no Devices page", async () => {
  onHomeServer();
  new FakeDevices().fault = 409;
  renderSettings(LIST);
  await waitFor(() => expect(location.pathname).toBe("/settings"));
  expect(screen.getByRole("link", { name: new RegExp(copy.settings.homeServer) })).toBeVisible();
  expect(screen.queryByRole("link", { name: new RegExp(words.title) })).toBeNull();
});

it("a device that is not linked itself has no Devices page, so it never asks for a code", async () => {
  new FakeDevices([LAPTOP]);
  renderSettings(`${LIST}/add`);
  await waitFor(() => expect(location.pathname).toBe("/settings"));
});

it("a rename goes to the list of devices and says the new name", async () => {
  const server = new FakeDevices();
  renderSettings(`${LIST}/${LAPTOP.id}`);
  await user.click(await screen.findByRole("button", { name: words.rename(LAPTOP.name) }));
  const field = await screen.findByLabelText(words.nameLabel);
  await user.clear(field);
  expect(screen.getByRole("button", { name: words.renameYes })).toBeDisabled();
  await user.type(field, "Studio laptop");
  await tapWhenReady(user, words.renameYes);

  expect(await screen.findByRole("heading", { name: "Studio laptop" })).toBeInTheDocument();
  expect(messages()).toEqual([words.renamed("Studio laptop")]);
  expect(server.sent).toEqual([`PATCH /api/devices/${LAPTOP.id} {"name":"Studio laptop"}`]);
});

it("delete another device asks first, then takes it off the list", async () => {
  const server = new FakeDevices();
  renderSettings(`${LIST}/${LAPTOP.id}`);
  await deleteNow(LAPTOP.name, words.deleteOther(LAPTOP.name));

  await waitFor(() => expect(messages()).toEqual([words.deleted(LAPTOP.name)]));
  expect(server.sent).toEqual([`DELETE /api/devices/${LAPTOP.id}`]);
  expect(await rows()).toEqual([
    `${PHONE.name}${words.thisDevice}`,
    `${words.add}${words.addHint}`,
  ]);
});

it("delete this device names what still syncs, clears its notes and keeps the changes", async () => {
  await putNotes([note("areas/garden.md", "- 2026-11-01 · Plant the beans.\n")]);
  await enqueue("inbox", { text: "Buy bean seeds" });
  new FakeDevices();
  renderSettings(`${LIST}/${PHONE.id}`);
  expect(await screen.findByText(words.syncingBody(1))).toBeInTheDocument();
  await deleteNow(PHONE.name, words.deleteSyncing(1));

  await waitFor(() => expect(linkStep()).toEqual({ at: "code" }));
  await waitFor(async () =>
    expect(await runStore(STORE.notes, "readonly", (store) => store.count())).toBe(0),
  );
  expect(isDeletedDevice()).toBe(true);
  expect((await list()).map((item) => item.payload)).toEqual([{ text: "Buy bean seeds" }]);
});

it("a delete that fails clears nothing, says so, and works on Try again", async () => {
  await putNotes([note("areas/garden.md", "- 2026-11-01 · Plant the beans.\n")]);
  const server = new FakeDevices();
  renderSettings(`${LIST}/${PHONE.id}`);
  await screen.findByRole("heading", { name: PHONE.name });
  server.fault = "offline";
  await deleteNow(PHONE.name, words.deleteThis);

  await user.click(await screen.findByRole("link", { name: new RegExp(words.notDeleted) }));
  expect(await screen.findByText(words.notDeletedBody(PHONE.name))).toBeInTheDocument();
  expect(linkStep()).toBeNull();
  expect(await runStore(STORE.notes, "readonly", (store) => store.count())).toBe(1);

  server.fault = null;
  await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));
  await waitFor(() => expect(linkStep()).toEqual({ at: "code" }));
});

it("Sync now on the page of this device sends its changes", async () => {
  await enqueue("inbox", { text: "Call the vet" });
  new FakeDevices();
  renderSettings(`${LIST}/${PHONE.id}`);
  await user.click(await screen.findByRole("button", { name: copy.settings.syncNow }));
  await waitFor(() => expect(messages()).toEqual([copy.sync.allSynced]));
  expect(screen.queryByText(words.syncingBody(1))).toBeNull();
});

it.each([
  ["offline", "offline", copy.states.offlineTitle, words.listOffline],
  ["an error", 500, copy.states.errorTitle(words.yours), words.errorBody],
] as const)("%s shows no list, and Try again loads it", async (_, fault, title, body) => {
  const server = new FakeDevices();
  server.fault = fault;
  renderSettings(LIST);
  expect(await screen.findByText(title)).toBeInTheDocument();
  expect(screen.getByText(body)).toBeInTheDocument();
  server.fault = null;

  await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));

  expect((await rows())[0]).toBe(`${PHONE.name}${words.thisDevice}`);
});

it("Add a device goes from the code to linking to linked, and Add another shows a code", async () => {
  vi.useFakeTimers({ toFake: ["Date", "setInterval", "clearInterval"], now: DEVICES_NOW });
  const server = new FakeDevices();
  renderSettings(`${LIST}/add`);
  expect(await screen.findByRole("img", { name: words.qr })).toBeInTheDocument();

  const added = stored("c41d2e90-tablet", "", { type: "tablet" });
  server.devices = [LAPTOP, PHONE, added];
  await nextPoll();
  expect(await screen.findByText(words.linkingTitle)).toBeInTheDocument();
  expect(screen.queryByRole("img", { name: words.qr })).toBeNull();

  server.devices = [LAPTOP, PHONE, { ...added, name: "Kitchen tablet" }];
  await nextPoll();
  expect(await screen.findByText(words.linkedTitle("Kitchen tablet"))).toBeInTheDocument();

  await user.click(screen.getByRole("button", { name: words.another }));
  expect(await screen.findByRole("img", { name: words.qr })).toBeInTheDocument();
});
