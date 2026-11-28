import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { Toasts } from "@/components/toast/toasts.tsx";
import { saveFlow } from "@/flows/save-flow.ts";
import { list, remove } from "@/lib/sync/outbox.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { queueInbox, registerWrites } from "@/lib/sync/writes.ts";
import { unlockTestVault } from "../../helpers.ts";

beforeAll(unlockTestVault);

beforeEach(async () => {
  Element.prototype.setPointerCapture ??= () => {};
  global.ResizeObserver ??= class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
  vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new TypeError("offline")));
  for (const item of await list()) await remove(item.id);
  clearToasts();
  resetSyncState();
  registerWrites();
});

afterEach(() => {
  act(() => clearToasts());
  cleanup();
});

describe("toast Undo on a write still in the offline queue", () => {
  it("takes the write out of the queue and says it is undone", async () => {
    render(<Toasts />);
    await act(() => saveFlow(() => queueInbox("Book the cottage"), "Saved"));
    expect(await list()).toHaveLength(1);

    await userEvent.click(await screen.findByRole("button", { name: /^Undo: / }));

    await vi.waitFor(async () => expect(await list()).toEqual([]));
    expect(await screen.findByText("Undone")).toBeTruthy();
  });
});
