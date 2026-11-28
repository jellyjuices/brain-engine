import "fake-indexeddb/auto";
import { act, cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import * as writes from "@/lib/sync/writes.ts";
import { IntakeScreen } from "@/screens/intake/intake.tsx";
import { unlockTestVault } from "../../helpers.ts";

const QUESTION = "What made weeks feel lighter in the past?";
const ANSWER = "Honestly the long walks on Sundays, no phone.";

let release: () => void;
let held: Promise<void>;
let fetchMock: ReturnType<typeof vi.fn>;

function reply(body: unknown) {
  return new Response(JSON.stringify(body), { status: 200 });
}

function holdWrites() {
  held = new Promise((resolve) => {
    release = () => resolve();
  });
}

function writeCalls() {
  return fetchMock.mock.calls.filter(([url]) => url === "/api/intake/save").length;
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  for (const item of await list()) await remove(item.id);
  writes.registerWrites();
  holdWrites();
  fetchMock = vi.fn().mockImplementation(async (url: string) => {
    if (url === "/api/intake/next")
      return reply({ threads: [{ question: QUESTION, lens: "wellbeing", privacy: "full" }] });
    await held;
    return reply({ path: "me/wellbeing.md" });
  });
  vi.stubGlobal("fetch", fetchMock);
});

afterEach(() => {
  release();
  cleanup();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

async function typeAnswer() {
  const user = userEvent.setup({ delay: null });
  render(<IntakeScreen />);
  await user.type(await screen.findByLabelText(copy.intake.answer), ANSWER);
  return { user, next: screen.getByRole("button", { name: copy.intake.next }) };
}

describe("intake buttons while the server is slow", () => {
  it("shows Next as busy at once and ignores a second tap", async () => {
    const { user, next } = await typeAnswer();
    await user.dblClick(next);
    expect(next).toHaveAttribute("aria-busy", "true");
    expect(next).toBeDisabled();
    await user.click(next);
    release();
    await screen.findByText(copy.intake.noneTitle);
    expect(writeCalls()).toBe(1);
    expect(await list()).toHaveLength(0);
  });

  it("writes once when two taps land before the screen redraws", async () => {
    const { next } = await typeAnswer();
    act(() => {
      fireEvent.click(next);
      fireEvent.click(next);
    });
    release();
    await screen.findByText(copy.intake.noneTitle);
    expect(writeCalls()).toBe(1);
  });

  it("shows Skip as disabled while it waits and writes once", async () => {
    const user = userEvent.setup({ delay: null });
    render(<IntakeScreen />);
    const later = await screen.findByRole("button", { name: copy.intake.later });
    await user.dblClick(later);
    expect(later).toBeDisabled();
    expect(screen.getByRole("button", { name: copy.intake.next })).toBeDisabled();
    release();
    await screen.findByText(copy.intake.noneTitle);
    expect(fetchMock.mock.calls.filter(([url]) => url === "/api/intake/skip")).toHaveLength(1);
  });

  it("brings Next back with an error toast and keeps the typed answer when the write fails", async () => {
    const { user, next } = await typeAnswer();
    vi.spyOn(writes, "queueIntakeSave").mockRejectedValueOnce(new Error("disk"));
    await user.click(next);
    await waitFor(() => expect(next).toBeEnabled());
    expect(next).not.toHaveAttribute("aria-busy");
    expect(toastSnapshot().some((t) => t.message === copy.toast.failed)).toBe(true);
    expect(screen.getByLabelText(copy.intake.answer)).toHaveValue(ANSWER);
    expect(writeCalls()).toBe(0);
  });
});
