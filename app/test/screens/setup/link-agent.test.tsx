import "fake-indexeddb/auto";
import { cleanup, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import type { AgentRead, FoundModel } from "@/lib/sync/agent-api.ts";
import { fakeTimeouts, tapWhenFree, tapWhenReady } from "../../helpers.ts";
import { renderSettings } from "../settings/render-settings.tsx";
import { fakeAgentServer, LARGE, SMALL } from "./agent-server.ts";

const words = copy.setup.agent;
const EARLIER = "2026-11-05T08:00:00.000Z";
const LATER = "2026-11-05T09:00:00.000Z";
const NO_ANSWER = { status: 400, body: { error: "The helper is not running.", reason: "down" } };
const NOT_LINKED = { kind: "none", name: null } as const;
const CLAUDE_WAIT_MS = 130_000;

function markHomeServer() {
  const mark = document.createElement("meta");
  mark.name = "brain-local";
  document.head.append(mark);
}

beforeEach(markHomeServer);

afterEach(() => {
  cleanup();
  stopRouter();
  clearToasts();
  document.querySelector('meta[name="brain-local"]')?.remove();
  document.body.removeAttribute("style");
  vi.useRealTimers();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function open(agent: Partial<AgentRead> = {}, models: FoundModel[] = [], path = "/setup/agent") {
  const server = fakeAgentServer(agent, models);
  renderSettings(path);
  const user = userEvent.setup({ delay: null });
  return { server, user, tap: tapper(user) };
}

function tapper(user: ReturnType<typeof userEvent.setup>) {
  return async (name: string | RegExp) => user.click(await screen.findByRole("button", { name }));
}

function heading(name: string) {
  return screen.findByRole("heading", { name });
}

const other = new RegExp(words.other);
const claude = new RegExp(words.claudeHint);
const useApp = new RegExp(words.useApp);
const ownModel = new RegExp(words.local);

describe("a model on the home server", () => {
  it("links the one model found, then Done goes back to Home server with its name", async () => {
    const { server, tap } = open({}, [LARGE], "/settings/server");
    const name = new RegExp(`${words.title}.*${words.notSetUp}`);
    await userEvent.click(await screen.findByRole("link", { name }));
    await tap(copy.setup.next);
    await tap(words.confirm(LARGE.name));
    expect(await heading(words.linked(LARGE.name))).toBeVisible();
    expect(server.links).toEqual([{ kind: "local", url: LARGE.url, model: LARGE.name }]);

    await tap(copy.common.done);

    expect(await screen.findByText(LARGE.name)).toBeVisible();
    expect(location.pathname).toBe("/settings/server");
  });

  it("starts at the list on the linked model, and links the other one that is picked", async () => {
    const { server, tap } = open({ kind: "local", name: SMALL.name }, [LARGE, SMALL]);
    expect(await screen.findByLabelText(copy.sort.picked(SMALL.name))).toBeVisible();

    await tap(new RegExp(LARGE.name));
    await tap(words.confirm(LARGE.name));

    expect(await heading(words.linked(LARGE.name))).toBeVisible();
    expect(server.links).toEqual([{ kind: "local", url: LARGE.url, model: LARGE.name }]);
  });

  it("with none found, the setup steps search again until a model runs", async () => {
    const { server, tap } = open();
    await tap(copy.setup.next);
    await tap(ownModel);
    await tap(words.setUpNext);
    await vi.waitFor(() =>
      expect(toastSnapshot().map((t) => t.message)).toEqual([words.noneAgain]),
    );
    server.models = [LARGE];

    await tap(words.setUpNext);

    expect(await screen.findByRole("button", { name: words.confirm(LARGE.name) })).toBeEnabled();
  });

  it("a model that does not answer says so, and links when it answers", async () => {
    const { server, tap } = open({}, [LARGE, SMALL]);
    server.refusal = NO_ANSWER;
    await tap(copy.setup.next);
    await tap(words.confirm(LARGE.name));
    expect(await heading(words.stopped)).toBeVisible();
    expect(screen.getByText(words.stoppedWhat(LARGE.name, LARGE.from))).toBeVisible();
    expect(screen.getByText(words.safe)).toBeVisible();
    server.refusal = undefined;

    await tap(words.checkAgain);

    expect(await heading(words.linked(LARGE.name))).toBeVisible();
  });
});

describe("Claude", () => {
  const app = { kind: "local", name: LARGE.name } as const;

  async function openClaude(agent: Partial<AgentRead>) {
    const opened = open(agent, [LARGE]);
    await opened.tap(useApp);
    await opened.tap(claude);
    await heading(words.claudeQuestion);
    return opened;
  }

  it("gives the file, the address and a token, and links after Claude calls", async () => {
    const files = vi.spyOn(URL, "createObjectURL").mockReturnValue("blob:sample");
    vi.spyOn(HTMLAnchorElement.prototype, "click").mockReturnValue();
    const { server, tap } = await openClaude({ ...app, last_call: EARLIER });
    await tap(words.claudeDownload);
    expect(await screen.findByText(words.claudeDownloaded)).toBeVisible();
    expect(await (files.mock.calls[0]![0] as Blob).text()).toBe("PK file");
    expect(screen.getByText(`${location.origin}/mcp`)).toBeVisible();
    await tap(copy.common.copyItem(words.token));
    expect(await navigator.clipboard.readText()).toBe("sample-token-1");
    server.agent = { ...server.agent, last_call: LATER };

    await tap(words.claudeNext);

    expect(await heading(words.linked("Claude"))).toBeVisible();
    expect(server.links).toEqual([{ kind: "claude" }]);
  });

  it("with no new call in 2 minutes, says so and links nothing", async () => {
    const { server } = await openClaude({ ...app, last_call: EARLIER });
    const user = fakeTimeouts();
    await user.click(screen.getByRole("button", { name: words.claudeNext }));

    await vi.advanceTimersByTimeAsync(CLAUDE_WAIT_MS);

    expect(await heading(words.claudeSilent)).toBeVisible();
    expect(screen.getByText(words.safeLinked)).toBeVisible();
    expect(screen.getByRole("button", { name: words.checkAgain })).toBeEnabled();
    expect(server.links).toEqual([]);
  });

  it("keeps a token that is there already, and makes a new one only after a yes", async () => {
    const { server, user, tap } = await openClaude({ ...app, has_token: true });
    expect(await screen.findByText(words.tokenKept)).toBeVisible();
    expect(server.tokens).toBe(0);
    await tap(words.newToken);
    await screen.findByRole("dialog");

    await tapWhenReady(user, words.newToken);

    expect(await screen.findByText("sample-token-1")).toBeVisible();
    await tapWhenFree(user, copy.common.back);
    await tap(claude);
    expect(await screen.findByText("sample-token-1")).toBeVisible();
    expect(server.tokens).toBe(1);
  });
});

it("another AI app is saved, and the page says that it links later", async () => {
  const { server, tap } = open(NOT_LINKED, [LARGE]);
  await tap(copy.setup.next);
  await tap(useApp);
  await tap(other);
  expect(await heading(words.waits)).toBeVisible();
  expect(server.links).toEqual([{ kind: "other" }]);
});

it("Skip goes back to Home server and links nothing", async () => {
  const { server, tap } = open();
  await tap(copy.setup.skip);
  await vi.waitFor(() => expect(location.pathname).toBe("/settings/server"));
  expect(server.links).toEqual([]);
});

it("Back goes up one page at a time, from Claude and from the setup steps", async () => {
  const { tap } = open();
  await tap(copy.setup.next);
  await tap(useApp);
  await tap(claude);
  await tap(copy.common.back);
  expect(await heading(words.apps)).toHaveFocus();
  await tap(copy.common.back);
  await tap(ownModel);
  expect(await heading(words.setUp)).toBeVisible();
  await tap(copy.common.back);
  expect(await heading(words.none)).toBeVisible();
  await tap(copy.common.back);
  expect(await heading(words.intro)).toBeVisible();
});

it("a stopped home server says so on the page, and Try again opens the pages", async () => {
  const server = fakeAgentServer({}, [LARGE]);
  server.away = true;
  renderSettings("/setup/agent");
  const retry = await screen.findByRole("button", { name: copy.common.tryAgain });
  expect(screen.getByText(copy.common.noServer)).toBeVisible();
  server.away = false;

  await userEvent.click(retry);

  expect(await heading(words.intro)).toBeVisible();
});

it("a check that the home server refuses keeps the page and says why", async () => {
  const { server, tap } = open({}, [LARGE]);
  server.refusal = { status: 409, body: { error: "AI is off", reason: "aiOff" } };
  await tap(copy.setup.next);
  await tap(words.confirm(LARGE.name));
  await vi.waitFor(() => expect(toastSnapshot().map((t) => t.message)).toEqual(["AI is off"]));
  expect(screen.getByRole("button", { name: words.confirm(LARGE.name) })).toBeEnabled();
});

describe("on another device", () => {
  beforeEach(() => document.querySelector('meta[name="brain-local"]')?.remove());

  it("the row shows the name and opens nothing", async () => {
    open({ kind: "local", name: LARGE.name }, [], "/settings/server");
    expect(await screen.findByText(LARGE.name)).toBeVisible();
    expect(screen.queryByRole("link", { name: new RegExp(words.title) })).toBeNull();
  });

  it("the address says to use the home server", async () => {
    open();
    expect(await screen.findByText(copy.setup.onlyHere)).toBeVisible();
  });
});
