import "fake-indexeddb/auto";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import {
  afterEach,
  beforeAll,
  beforeEach,
  describe,
  expect,
  it,
  vi,
  type MockInstance,
} from "vitest";
import { copy } from "@/content/index.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { fastPasswordKeys } from "../../helpers.ts";
import { BUSY_CODE, DEVICE_ID, FakeWorker, GOOD_CODE, OLD_CODE, PASSWORD } from "./fake-worker.ts";
import { comeBackAfterApproval } from "./wait-for-approval.ts";

vi.mock("@/shell/app.tsx", () => ({
  mountApp: (root: HTMLElement) => {
    root.append(Object.assign(document.createElement("p"), { textContent: "Garden plan" }));
    return () => {};
  },
}));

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
function codeField() {
  return screen.findByRole("textbox", { name: words.codeLabel });
}
function namePage() {
  return screen.findByRole("main", { name: words.nameTitle });
}
async function symbolsShown() {
  const symbols = await screen.findByRole("list", { name: words.symbols });
  return within(symbols)
    .getAllByRole("listitem")
    .map((symbol) => symbol.textContent);
}
function lockPage() {
  return screen.findByRole("dialog", { name: copy.lock.dialog });
}
async function finish(password: string) {
  const field = await screen.findByLabelText(words.password);
  await user.clear(field);
  await user.type(field, password);
  await user.click(screen.getByRole("button", { name: /^Link / }));
}
function namesSent() {
  return worker.calls.filter((call) => call.startsWith("PATCH"));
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

describe("link with a code", () => {
  it("a typed code, then the name and the password, links the device and opens the app", async () => {
    await openAppAt("/");
    await user.type(await codeField(), "7kqm-4txb");
    await comeBackAfterApproval();
    const name = await screen.findByLabelText(words.name);
    expect(name).toHaveValue(words.deviceNames.laptop);
    await user.clear(name);
    await user.type(name, "Work laptop");
    await finish(PASSWORD);
    expect(await screen.findByText(words.doneTitle("Work laptop"))).toBeVisible();
    expect(screen.queryByText("Garden plan")).toBeNull();
    await user.click(await screen.findByRole("button", { name: words.open("Ottilie") }));
    expect(await screen.findByText("Garden plan")).toBeVisible();
    expect(worker.device).toEqual({ type: "laptop", name: "Work laptop" });
  });

  it("a code in the address leaves the address, sends the name and type, and shows the 4 symbols", async () => {
    worker.approval = "waiting";
    await openAppAt(`/pair#${GOOD_CODE}`);
    expect(location.pathname + location.hash).toBe("/");
    expect(await symbolsShown()).toEqual(["Boat", "Cat", "Key", "Sun"]);
    expect(worker.device).toEqual({ type: "laptop", name: words.deviceNames.laptop });
  });

  it("an app that opens again while it waits shows the same symbols", async () => {
    worker.approval = "waiting";
    await openAppAt(`/pair#${GOOD_CODE}`);
    await symbolsShown();
    await openAppAt("/");
    expect(await symbolsShown()).toEqual(["Boat", "Cat", "Key", "Sun"]);
  });

  it.each([
    { how: "refused", later: 30_000, title: words.refused.title },
    { how: "over in time", later: 121_000, title: words.timedOut.title },
  ])("a claim that is $how says so, and Start again asks for a code", async ({ later, title }) => {
    worker.approval = "gone";
    await openAppAt(`/pair#${GOOD_CODE}`);
    await symbolsShown();
    vi.spyOn(Date, "now").mockReturnValue(Date.now() + later);
    await comeBackAfterApproval();
    expect(await screen.findByText(title)).toBeVisible();
    await user.click(screen.getByRole("button", { name: words.startAgain }));
    expect(await codeField()).toHaveValue("");
  });

  it.each([
    { answer: "wrong", code: "AAAA2222", title: words.problems.wrong.title },
    { answer: "expired", code: OLD_CODE, title: words.problems.expired.title },
    { answer: "too many tries", code: BUSY_CODE, title: words.problems.wrong.title },
  ])("a code that is $answer shows the error, then an empty code", async ({ code, title }) => {
    await openAppAt(`/pair#${code}`);
    expect(await screen.findByText(title)).toBeVisible();
    await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));
    expect(await codeField()).toHaveValue("");
  });

  it("with no network, Try again sends the same code", async () => {
    worker.offline = true;
    await openAppAt(`/pair#${GOOD_CODE}`);
    expect(await screen.findByText(words.problems.offline.title)).toBeVisible();
    worker.offline = false;
    await user.click(screen.getByRole("button", { name: copy.common.tryAgain }));
    await comeBackAfterApproval();
    expect(await namePage()).toBeVisible();
  });

  it("a wrong password keeps the name, and the name goes out once", async () => {
    await openAppAt(`/pair#${GOOD_CODE}`);
    await comeBackAfterApproval();
    await user.type(await screen.findByLabelText(words.name), " 2");
    await finish("wrong river 1");
    expect(await screen.findByText(copy.lock.wrong)).toBeVisible();
    expect(screen.getByLabelText(words.name)).toHaveValue("Laptop 2");
    await finish(PASSWORD);
    expect(await screen.findByText(words.doneTitle("Laptop 2"))).toBeVisible();
    expect(namesSent()).toHaveLength(1);
  });

  it.each([
    { fault: "offline" as const, what: "did not send" },
    { fault: "lost" as const, what: "landed with no answer" },
  ])("a name that $what says so, and a second try links the device", async ({ fault }) => {
    worker.nameFault = fault;
    await openAppAt(`/pair#${GOOD_CODE}`);
    await comeBackAfterApproval();
    await finish(PASSWORD);
    expect(await screen.findByText(words.nameOffline)).toBeVisible();
    expect(screen.queryByText("Garden plan")).toBeNull();
    await finish(PASSWORD);
    expect(await screen.findByText(words.doneTitle("Laptop"))).toBeVisible();
    expect(worker.device.name).toBe("Laptop");
  });

  it("an app that closed after the approval opens on the name page, until the password is right", async () => {
    await openAppAt(`/pair#${GOOD_CODE}`);
    await comeBackAfterApproval();
    await namePage();
    await openAppAt("/");
    await namePage();
    expect(localStorage.getItem(LOCAL.unnamedDevice)).toBe(DEVICE_ID);
    await finish("wrong river 1");
    await screen.findByText(copy.lock.wrong);
    await openAppAt("/");
    expect(await namePage()).toBeVisible();
    await finish(PASSWORD);
    await screen.findByText(words.doneTitle("Laptop"));
    expect(localStorage.getItem(LOCAL.unnamedDevice)).toBeNull();
  });
});

describe("no link pages", () => {
  it("a device that is linked already keeps the unlock page and does not use the code", async () => {
    worker.linked = true;
    await openAppAt(`/pair#${GOOD_CODE}`);
    expect(await lockPage()).toBeVisible();
    expect(worker.calls).not.toContain("POST /api/pair");
  });

  it.each(["/", "/pair", `/pair#${GOOD_CODE}`])(
    "with the check off, %s shows the unlock page and asks for no code",
    async (address) => {
      worker.pairing = false;
      await openAppAt(address);
      expect(await lockPage()).toBeVisible();
      expect(screen.queryByLabelText(words.codeLabel)).toBeNull();
      expect(worker.calls).toEqual(["GET /api/unlock"]);
    },
  );
});

it("a 401 for the device while the app is open closes the app and asks for a code", async () => {
  worker.pairing = false;
  await openAppAt("/");
  await user.type(await screen.findByLabelText(copy.lock.password), PASSWORD);
  await user.click(screen.getByRole("button", { name: copy.lock.unlock }));
  await screen.findByText("Garden plan");
  worker.pairing = true;
  await (await import("@/lib/sync/api.ts")).api("/api/changes");
  expect(await codeField()).toBeVisible();
  expect(screen.queryByText("Garden plan")).toBeNull();
});
