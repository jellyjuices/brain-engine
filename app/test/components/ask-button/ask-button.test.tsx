import { beforeEach, afterEach, describe, expect, it, vi } from "vitest";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { AskButton } from "@/components/ask-button/ask-button.tsx";

const reply = {
  current: null as { ok: true; status: number; data: { helper: string } } | null,
};

const apiMock = vi.hoisted(() => vi.fn(async () => reply.current));
const goMock = vi.hoisted(() => vi.fn());

vi.mock("@/lib/sync/api.ts", () => ({
  api: apiMock,
}));
vi.mock("@/lib/platform/router.ts", async (original) => ({
  ...(await original<typeof import("@/lib/platform/router.ts")>()),
  go: goMock,
}));

function say(helper: string) {
  reply.current = { ok: true, status: 200, data: { helper } };
}

describe("AskButton", () => {
  beforeEach(() => {
    reply.current = null;
    apiMock.mockClear();
    goMock.mockClear();
  });

  afterEach(cleanup);

  it("opens the Ask page when the helper is on", async () => {
    say("on");
    render(<AskButton />);
    await waitFor(() => expect(screen.getByRole("button", { name: "Ask" })).toBeEnabled());
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(goMock).toHaveBeenCalledWith("/ask");
  });

  it.each(["off", "not answering"])("is disabled and calls nothing when %s", async (helper) => {
    say(helper);
    render(<AskButton />);
    await waitFor(() => expect(apiMock).toHaveBeenCalled());
    await userEvent.click(screen.getByRole("button", { name: "Ask" }));
    expect(screen.getByRole("button", { name: "Ask" })).toBeDisabled();
    expect(goMock).not.toHaveBeenCalled();
  });

  it("shows the offline status and no button when it gets an offline label", () => {
    say("on");
    render(<AskButton offlineLabel="Offline" />);
    expect(screen.getByRole("status")).toHaveTextContent("Offline");
    expect(screen.queryByRole("button")).toBeNull();
  });
});
