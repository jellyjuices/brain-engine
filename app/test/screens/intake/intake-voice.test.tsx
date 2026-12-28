import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { editableText } from "@/lib/platform/editable.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { IntakeScreen } from "@/screens/intake/intake.tsx";
import { unlockTestVault } from "../../helpers.ts";
import { SAID, fakeMic, fakeServer, type FakeServer } from "../../voice-fakes.ts";

const QUESTION = "What made weeks feel lighter in the past?";

function serve(start: Partial<FakeServer> = {}) {
  const server = fakeServer(start);
  const voiceFetch = fetch;
  const next = { threads: [{ question: QUESTION, lens: "wellbeing", privacy: "full" }] };
  vi.stubGlobal("fetch", async (url: string, init?: RequestInit) =>
    url === "/api/intake/next" ? new Response(JSON.stringify(next)) : voiceFetch(url, init),
  );
  return server;
}

async function record() {
  render(<IntakeScreen />);
  const user = userEvent.setup({ delay: null });
  await user.click(await screen.findByRole("button", { name: copy.voice.speak }));
  await screen.findByRole("button", { name: copy.voice.stop });
  return user;
}

function boxText() {
  return editableText(screen.getByLabelText(copy.intake.answer));
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  localStorage.clear();
  await clearStore();
  fakeMic();
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

describe("the mic in the intake", () => {
  it("Skip and Next are off during a recording, and its text lands in the box", async () => {
    serve();
    const user = await record();
    expect(screen.getByRole("button", { name: copy.intake.skip })).toBeDisabled();
    expect(screen.getByRole("button", { name: copy.intake.next })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: copy.voice.stop }));
    await waitFor(() => expect(boxText()).toBe(SAID));
    expect(screen.getByRole("button", { name: copy.intake.next })).toBeEnabled();
  });

  it("Done during a recording shows the last page, and the text is kept in the box", async () => {
    serve();
    const user = await record();
    await user.click(screen.getByRole("button", { name: copy.common.done }));
    await user.click(await screen.findByRole("button", { name: copy.intake.keepGoing }));
    await waitFor(() => expect(boxText()).toBe(SAID));
  });

  it("shows no mic when voice is not ready", async () => {
    localStorage.setItem("brain:voice-ready", "true");
    serve({ ready: false });
    render(<IntakeScreen />);
    await screen.findByLabelText(copy.intake.answer);
    await waitFor(() =>
      expect(screen.queryByRole("button", { name: copy.voice.speak })).not.toBeInTheDocument(),
    );
  });
});
