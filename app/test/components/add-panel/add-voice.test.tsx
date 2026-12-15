import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { editableText } from "@/lib/platform/editable.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { list } from "@/lib/sync/outbox.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { SAID, fakeMic, fakeServer, headerOf, type FakeServer } from "../../voice-fakes.ts";

vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn(), navigate: vi.fn() }));

beforeAll(async () => {
  await unlockTestVault();
  registerWrites();
});
beforeEach(async () => {
  localStorage.clear();
  await clearStore();
});
afterEach(() => {
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

async function openJournal(server: FakeServer) {
  const opened = await openPanel("Journal");
  await waitFor(() => expect(server.sent.map((s) => s.path)).toContain("/api/voice"));
  return opened;
}

async function openPanel(kind: "Journal" | "To-do") {
  const user = userEvent.setup({ delay: null });
  render(
    <>
      <AddPanel />
      <Toasts />
    </>,
  );
  await user.click(screen.getByRole("button", { name: "Add" }));
  await user.click(screen.getByRole("menuitem", { name: kind }));
  const box = await screen.findByRole("textbox", { name: kind });
  return { user, box };
}

async function speak(server: FakeServer) {
  const opened = await openJournal(server);
  await opened.user.click(await screen.findByRole("button", { name: "Speak" }));
  await opened.user.click(await screen.findByRole("button", { name: "Done" }));
  return opened;
}

function sentAudio(server: FakeServer) {
  return server.sent.filter((s) => s.path.startsWith("/api/journal/audio?client_id="));
}

async function saveButton() {
  const save = await screen.findByRole("button", { name: "Save" });
  await waitFor(() => expect(save).toBeEnabled());
  return save;
}

async function kinds() {
  return (await list()).map((item) => item.kind);
}

function journalPaths(server: FakeServer) {
  return server.sent
    .filter((s) => s.method === "POST" && s.path.startsWith("/api/journal"))
    .map((s) => s.path.split("?")[0]);
}

describe("the mic in the Add panel", () => {
  beforeEach(() => fakeMic());

  it("shows right before full screen in a journal when voice is set up", async () => {
    await openJournal(fakeServer({ ready: true }));
    await screen.findByRole("button", { name: "Speak" });
    const tools = screen.getAllByRole("button").map((b) => b.getAttribute("aria-label"));
    expect(tools.slice(tools.indexOf("Speak"), tools.indexOf("Speak") + 2)).toEqual([
      "Speak",
      "Full screen",
    ]);
  });

  it("goes away when the home server says voice is not set up", async () => {
    localStorage.setItem("brain:voice-ready", "true");
    await openJournal(fakeServer({ ready: false }));
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: "Speak" })).not.toBeInTheDocument(),
    );
  });

  it("does not show for a to-do", async () => {
    localStorage.setItem("brain:voice-ready", "true");
    fakeServer({ ready: true });
    await openPanel("To-do");
    expect(screen.queryByRole("button", { name: "Speak" })).not.toBeInTheDocument();
  });
});

describe("recording", () => {
  beforeEach(() => fakeMic());

  it("shows the time, Pause and Done in place of the format tools while it records", async () => {
    const { user } = await openJournal(fakeServer());
    await user.click(await screen.findByRole("button", { name: "Speak" }));
    await screen.findByRole("button", { name: "Done" });
    expect([
      screen.getByRole("status").textContent,
      screen.queryByRole("button", { name: "Pause" }) !== null,
      screen.queryByRole("button", { name: "Stop" }),
      screen.queryByRole("button", { name: "Bold" }),
    ]).toEqual(["0:00", true, null, null]);
  });

  it("Done puts the text in the box and the main button says Save again", async () => {
    const server = fakeServer();
    const { box } = await speak(server);
    await waitFor(() => expect(editableText(box)).toBe(SAID));
    expect([
      screen.queryByRole("button", { name: "Save" }) !== null,
      screen.queryByRole("button", { name: "Done" }),
    ]).toEqual([true, null]);
  });

  it("Pause holds the time and the button says Continue", async () => {
    const { user } = await openJournal(fakeServer());
    await user.click(await screen.findByRole("button", { name: "Speak" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    expect([
      screen.getByRole("status").textContent,
      screen.queryByRole("button", { name: "Continue" }) !== null,
    ]).toEqual(["0:00 · Paused", true]);
  });

  it("Continue goes back to recording", async () => {
    const { user } = await openJournal(fakeServer());
    await user.click(await screen.findByRole("button", { name: "Speak" }));
    await user.click(screen.getByRole("button", { name: "Pause" }));
    await user.click(screen.getByRole("button", { name: "Continue" }));
    expect([
      screen.getByRole("status").textContent,
      screen.queryByRole("button", { name: "Pause" }) !== null,
    ]).toEqual(["0:00", true]);
  });

  it("shows a chip for the recording after Done", async () => {
    const server = fakeServer();
    const { box } = await speak(server);
    await waitFor(() => expect(editableText(box)).toBe(SAID));
    expect(screen.getByRole("button", { name: "Delete the recording" })).toBeInTheDocument();
  });

  it("Delete the recording takes the chip away", async () => {
    const server = fakeServer();
    const { user } = await speak(server);
    await user.click(await screen.findByRole("button", { name: "Delete the recording" }));
    expect(screen.queryByRole("button", { name: "Play" })).not.toBeInTheDocument();
  });

  it("sends no recording on Save after Delete the recording", async () => {
    const server = fakeServer();
    const { user } = await speak(server);
    await user.click(await screen.findByRole("button", { name: "Delete the recording" }));
    await user.click(await saveButton());
    await waitFor(async () => expect(await kinds()).toContain("draft-drop"));
    expect(journalPaths(server)).toEqual(["/api/journal"]);
  });

  it("puts the text in the box after Done and saves nothing", async () => {
    const server = fakeServer();
    const { box } = await speak(server);
    await waitFor(() => expect(editableText(box)).toBe(SAID));
    expect(await list()).toEqual([]);
  });

  it("sends the recording as a wav file", async () => {
    const server = fakeServer();
    const { box } = await speak(server);
    await waitFor(() => expect(editableText(box)).toBe(SAID));
    const sent = server.sent.find((s) => s.method === "POST" && s.path === "/api/voice");
    expect([sent?.type, await headerOf(sent?.body)]).toEqual(["audio/wav", ["RIFF", "WAVE"]]);
  });

  it("shows one plain toast when the server fails, and the panel keeps working", async () => {
    const server = fakeServer({ voice: { status: 500, data: { error: "whisper failed" } } });
    const { box } = await speak(server);
    expect(
      await screen.findByText("Could not make text from that recording. Try again or type it."),
    ).toBeInTheDocument();
    expect([
      editableText(box),
      screen.getByRole("button", { name: "Speak" }).getAttribute("aria-pressed"),
    ]).toEqual(["", "false"]);
  });

  it("sends the recording with the journal entry on Save", async () => {
    const server = fakeServer();
    const { user, box } = await speak(server);
    await waitFor(() => expect(editableText(box)).toBe(SAID));
    await user.click(await saveButton());
    await waitFor(async () => expect(await kinds()).toContain("draft-drop"));
    expect([journalPaths(server), sentAudio(server)[0]?.type]).toEqual([
      ["/api/journal", "/api/journal/audio"],
      "audio/webm",
    ]);
  });

  it("sends no recording for a typed journal entry", async () => {
    const server = fakeServer();
    const { user, box } = await openJournal(server);
    typeInto(box, "Walked home with Mika");
    await user.click(await saveButton());
    await waitFor(async () => expect(await kinds()).toContain("draft-drop"));
    expect(journalPaths(server)).toEqual(["/api/journal"]);
  });

  it("keeps the recording when offline and tells the owner", async () => {
    const server = fakeServer({ voice: "offline" });
    await speak(server);
    expect(
      await screen.findByText("Recording kept. Its text goes to your journal once you are online."),
    ).toBeInTheDocument();
    expect((await list()).map((item) => item.kind)).toEqual(["voice"]);
  });
});

describe("a denied mic", () => {
  it("shows one plain toast and the mic stays ready", async () => {
    fakeMic(false);
    const { user } = await openJournal(fakeServer());
    await user.click(await screen.findByRole("button", { name: "Speak" }));
    expect(
      await screen.findByText(
        "The mic is off for this app. Allow it in your device settings to speak.",
      ),
    ).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Speak" })).toHaveAttribute("aria-pressed", "false");
  });
});
