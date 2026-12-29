import "fake-indexeddb/auto";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import type { AgentRead } from "@/lib/sync/agent-api.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";
import { tapWhenReady } from "../../helpers.ts";
import { fakeAgentServer, LARGE, SMALL } from "../setup/agent-server.ts";
import { renderSettings } from "./render-settings.tsx";

const words = copy.setup.agent;
const PAGE = "/settings/server/agent";
const LINKED = { kind: "local", name: LARGE.name } as const;
const NO_ANSWER = { status: 400, body: { error: "The helper is not running.", reason: "down" } };

beforeEach(() => {
  resetSyncState();
  const mark = document.createElement("meta");
  mark.name = "brain-local";
  document.head.append(mark);
});

afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  document.querySelector('meta[name="brain-local"]')?.remove();
  document.body.removeAttribute("style");
  vi.unstubAllGlobals();
});

function open(agent: Partial<AgentRead>, path = PAGE) {
  const server = fakeAgentServer(agent, [LARGE, SMALL]);
  renderSettings(path);
  return { server, user: userEvent.setup({ delay: null }) };
}

function row(name: string) {
  return screen.findByRole("button", { name: new RegExp(name) });
}

function current() {
  return screen.getByLabelText(copy.common.current).closest("button, div")?.textContent;
}

describe("Linked agent in Settings", () => {
  it("a pick checks the model, then marks it as the linked agent", async () => {
    const { server, user } = open(LINKED);

    await user.click(await row(SMALL.name));

    await vi.waitFor(() => expect(current()).toContain(SMALL.name));
    expect(server.links).toEqual([{ kind: "local", url: SMALL.url, model: SMALL.name }]);
    expect(toastSnapshot().map((t) => t.message)).toEqual([words.nowLinked(SMALL.name)]);
  });

  it("a pick that does not answer keeps the old agent, and Check again links it", async () => {
    const { server, user } = open(LINKED);
    server.refusal = NO_ANSWER;
    await user.click(await row(SMALL.name));
    const problem = await screen.findByRole("alert");
    expect(within(problem).getByText(words.safeLinked)).toBeVisible();
    expect(current()).toContain(LARGE.name);
    server.refusal = undefined;

    await user.click(within(problem).getByRole("button", { name: words.checkAgain }));

    await vi.waitFor(() => expect(current()).toContain(SMALL.name));
    expect(screen.queryByRole("alert")).toBeNull();
  });

  it("Claude asks first, then opens its page, which says that the model stops", async () => {
    const { server, user } = open(LINKED);
    await user.click(await row(words.claude));
    expect(await screen.findByText(words.claudeAskBody)).toBeVisible();

    await tapWhenReady(user, words.claudeQuestion);

    expect(await screen.findByText(words.claudeStops(LARGE.name))).toBeVisible();
    expect(await screen.findByText("sample-token-1")).toBeVisible();
    expect(server.links).toEqual([]);
  });

  it("another AI app asks before it stops the model, and No keeps the model", async () => {
    const { server, user } = open(LINKED, "/setup/agent");
    await user.click(await row(words.useApp));
    await user.click(await row(words.other));
    expect(await screen.findByText(words.otherAskBody(LARGE.name))).toBeVisible();
    await tapWhenReady(user, words.keep);
    expect(server.links).toEqual([]);

    await user.click(await row(words.other));
    await tapWhenReady(user, words.otherAskYes);

    expect(await screen.findByRole("heading", { name: words.waits })).toBeVisible();
    expect(server.links).toEqual([{ kind: "other" }]);
  });

  it("Address and token makes a new token only after a yes, and shows it once", async () => {
    const { server, user } = open({ ...LINKED, has_token: true });
    await user.click(await screen.findByRole("link", { name: new RegExp(words.details) }));
    expect(await screen.findByText(`${location.origin}/mcp`)).toBeVisible();
    expect(screen.getByText(words.tokenKept)).toBeVisible();
    await user.click(screen.getByRole("button", { name: words.newToken }));
    expect(server.tokens).toBe(0);

    await tapWhenReady(user, words.newToken);

    expect(await screen.findByText("sample-token-1")).toBeVisible();
    expect(screen.getByText(words.tokenOnce)).toBeVisible();
  });

  it("with AI off, the row and the page say that the agent reads nothing", async () => {
    const server = fakeAgentServer(LINKED, [LARGE]);
    server.ai = false;
    renderSettings("/settings/server");

    await userEvent.click(await screen.findByText(`${LARGE.name} · ${words.aiOff}`));

    expect(await screen.findByText(words.aiOffHint)).toBeVisible();
    expect(screen.getByRole("link", { name: new RegExp(words.aiOffHint) })).toHaveAttribute(
      "href",
      "/settings/privacy",
    );
  });

  it("a linked model that is gone stays in the list and says so", async () => {
    open({ kind: "local", name: "gemma-3-27b" });
    expect(await screen.findByText(words.noAnswerNow)).toBeVisible();
    expect(current()).toContain("gemma-3-27b");
  });
});

describe("with no agent", () => {
  it("Needs you opens Link an agent", async () => {
    const { user } = open({}, "/settings");
    const link = await screen.findByRole("link", { name: new RegExp(words.intro) });
    expect(screen.getByRole("list", { name: copy.settings.needsYou })).toContainElement(link);

    await user.click(link);

    expect(location.pathname).toBe("/setup/agent");
  });

  it("another device sees no such line, and the page sends it to the home server", async () => {
    document.querySelector('meta[name="brain-local"]')?.remove();
    open({}, "/settings/server");
    expect(await screen.findByText(words.notSetUp)).toBeVisible();
    cleanup();
    open({}, "/settings");
    await screen.findByText(copy.settings.serverOnline);
    expect(screen.queryByText(words.needHint)).toBeNull();
    cleanup();

    open({});

    expect(await screen.findByText(copy.setup.onlyHere)).toBeVisible();
  });
});
