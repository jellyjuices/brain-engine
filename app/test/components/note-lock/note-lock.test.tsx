import "fake-indexeddb/auto";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { enrollDevice, forgetFingerprint } from "@/lib/lock/vault.ts";
import { go } from "@/lib/platform/router.ts";
import { LOCAL } from "@/lib/storage/keys.ts";
import { clearStore, putNotes } from "@/lib/storage/store.ts";
import { keepPrivateWords } from "@/lib/sync/private-words.ts";
import { ScreenHost } from "@/shell/screen-host.tsx";
import { closeSheets } from "../../close-sheets.ts";
import { endScreenTest, fastPasswordKeys, note, unlockTestVault } from "../../helpers.ts";
import { renderShell, resetShell } from "../../shell/shell-setup.tsx";

const words = copy.privacy.locked;
const PASSWORD = "test password";
const TEXT = "On the third floor.";
const OSEI = note("people/doctor.md", TEXT, {
  type: "Person",
  title: "Dr. Osei",
  meta: { type: "Person" },
});
const SLEEP = note("topics/sleep.md", "Ask [the doctor](../people/doctor.md) first.", {
  type: "Topic",
  title: "Sleep",
  meta: { type: "Topic" },
});

class FakeCredential {
  rawId = new TextEncoder().encode("osei").buffer;
}

function open(path: string) {
  renderShell("phone", path, <ScreenHost />);
  return userEvent.setup({ delay: null, pointerEventsCheck: 0 });
}

type User = ReturnType<typeof open>;

async function typePassword(user: User, typed: string) {
  await user.type(await screen.findByLabelText(words.password), `${typed}{Enter}`);
}

async function openByPassword(user: User) {
  await user.click(await screen.findByRole("button", { name: words.usePassword }));
  await typePassword(user, PASSWORD);
  await screen.findByText(TEXT);
}

async function findGate() {
  await screen.findByText(words.title);
  expect(screen.queryByText(TEXT)).toBeNull();
}

function setVisibility(state: DocumentVisibilityState) {
  vi.spyOn(document, "visibilityState", "get").mockReturnValue(state);
  act(() => void document.dispatchEvent(new Event("visibilitychange")));
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  fastPasswordKeys();
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  await clearStore();
  await putNotes([OSEI, SLEEP]);
  await keepPrivateWords(["Dr. Osei"]);
});

afterEach(async () => {
  vi.restoreAllMocks();
  await endScreenTest();
  await closeSheets();
  clearToasts();
  resetShell();
  localStorage.clear();
  await forgetFingerprint();
});

describe("a locked note, offline", () => {
  it("a wrong password asks again, and the right one opens the note", async () => {
    const user = open("/note/people/doctor.md");
    await findGate();
    expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent(words.hiddenTitle);
    expect(screen.queryByRole("button", { name: copy.lock.useFingerprint })).toBeNull();
    await user.click(screen.getByRole("button", { name: words.usePassword }));
    await typePassword(user, "not the password");
    expect(await screen.findByText(copy.lock.wrong)).toBeInTheDocument();
    await typePassword(user, PASSWORD);
    expect(await screen.findByText(TEXT)).toBeInTheDocument();
    expect(screen.getByText(words.relocks)).toBeInTheDocument();
  });

  it("the fingerprint opens it", async () => {
    vi.stubGlobal("PublicKeyCredential", FakeCredential);
    const credentials = { get: async () => new FakeCredential() };
    Object.defineProperty(navigator, "credentials", { value: credentials, configurable: true });
    const id = btoa("osei").replace(/=+$/, "");
    await enrollDevice(id);
    localStorage.setItem(LOCAL.fingerprintCredential, id);
    const user = open("/note/people/doctor.md");
    await user.click(await screen.findByRole("button", { name: copy.lock.useFingerprint }));
    expect(await screen.findByText(TEXT)).toBeInTheDocument();
  });

  it("a link from another note leads to the lock, and leaving the note locks it again", async () => {
    const user = open("/note/topics/sleep.md");
    await user.click(await screen.findByRole("link", { name: "@the doctor" }));
    await findGate();
    await openByPassword(user);
    act(() => go("/note/topics/sleep.md"));
    await user.click(await screen.findByRole("link", { name: "@the doctor" }));
    await findGate();
  });

  it("the app in the background locks it again", async () => {
    const user = open("/note/people/doctor.md");
    await openByPassword(user);
    setVisibility("hidden");
    setVisibility("visible");
    await findGate();
  });

  it("the editor opens with no second question", async () => {
    const user = open("/note/people/doctor.md");
    await openByPassword(user);
    act(() => go("/note/people/doctor.md?edit=1"));
    expect(await screen.findByRole("textbox", { name: copy.notes.editNote })).toHaveTextContent(
      TEXT,
    );
  });

  it("a private word typed in an open note does not close it", async () => {
    open("/note/topics/sleep.md");
    await screen.findByRole("link", { name: "@the doctor" });
    await act(() => putNotes([{ ...SLEEP, body: "Dr. Osei says to sleep." }]));
    expect(await screen.findByText("Dr. Osei says to sleep.")).toBeInTheDocument();
    await waitFor(() => expect(screen.getByText(words.relocks)).toBeInTheDocument());
  });
});

describe("a locked note in a list", () => {
  it("the folder shows Locked note, and its page opens the lock", async () => {
    const user = open("/brain/people");
    const row = await screen.findByRole("link", { name: new RegExp(words.hiddenTitle) });
    expect(row).toHaveTextContent(`${words.hiddenTitle}${words.mark}`);
    await user.click(row);
    await findGate();
  });
});
