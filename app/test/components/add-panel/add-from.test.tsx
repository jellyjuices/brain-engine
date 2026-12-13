import "fake-indexeddb/auto";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { AddPanel } from "@/components/add-panel/add-panel.tsx";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { clearStore } from "@/lib/storage/store.ts";
import { unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const queueInbox = vi.hoisted(() =>
  vi.fn(async (..._args: unknown[]) => ({
    id: "c0ffee05",
    kind: "inbox",
    payload: {},
    created_at: "2026-12-09T10:00:00",
  })),
);
vi.mock("@/lib/platform/router.ts", () => ({ go: vi.fn() }));
vi.mock("@/flows/save-flow.ts", () => ({
  saveFlow: async (write: () => unknown) => {
    write();
    return true;
  },
}));
vi.mock("@/lib/sync/writes.ts", () => ({
  queueInbox: (...args: unknown[]) => queueInbox(...args),
}));

beforeAll(unlockTestVault);
beforeEach(clearStore);
afterEach(cleanup);

describe("a to-do with from", () => {
  it("sends from to the outbox when saved", async () => {
    render(<AddPanel />);
    act(() => requestAdd({ from: "resources/shed-plan.md" }));
    const box = await screen.findByRole("textbox", { name: "To-do" });
    await new Promise((r) => setTimeout(r, 50));
    typeInto(box, "Ask Sam for the trailer");
    await screen.findByRole("button", { name: "Save" });
    const saveButton = screen.getByRole("button", { name: "Save" });
    await userEvent.click(saveButton);
    await new Promise((r) => setTimeout(r, 50));
    expect(queueInbox).toHaveBeenCalledWith(
      "Ask Sam for the trailer",
      undefined,
      [],
      undefined,
      "resources/shed-plan.md",
    );
  });
});
