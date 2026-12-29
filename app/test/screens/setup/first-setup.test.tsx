import "fake-indexeddb/auto";
import { cleanup, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { openSetupFirst } from "@/lib/flows/setup/setup-flow.ts";
import { HOME, stopRouter } from "@/lib/platform/router.ts";
import type { SetupChoice } from "@/lib/sync/setup-api.ts";
import { renderSettings } from "../settings/render-settings.tsx";
import { fakeAgentServer, LARGE } from "./agent-server.ts";

const words = copy.setup;
const NAME = "Ottilie";
const ADDRESS = "brain.otter-lane.workers.dev";
const LINKED = { kind: "local", name: LARGE.name } as const;
const OPEN: SetupChoice = { state: "open", skipped: [] };

type Server = ReturnType<typeof fakeAgentServer>;

beforeEach(() => {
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

function open(over: Partial<Server> = {}, path = "/setup") {
  const server = Object.assign(fakeAgentServer({}, [LARGE]), { setup: OPEN }, over);
  renderSettings(path);
  const user = userEvent.setup({ delay: null });
  async function tap(name: string | RegExp) {
    await user.click(await screen.findByRole("button", { name }));
  }
  return { server, tap };
}

function linkedServer() {
  return fakeAgentServer(LINKED).agent;
}

function heading(name: string) {
  return screen.findByRole("heading", { name });
}

function rail() {
  const steps = within(screen.getByRole("list", { name: words.rail })).getAllByRole("listitem");
  return steps.map((step) => step.textContent);
}

describe("the first setup", () => {
  it("goes from Welcome to Link an agent, and on to the next part when it is linked", async () => {
    const { tap } = open();
    expect(await heading(words.welcome)).toBeVisible();
    expect(await screen.findByText(words.welcomeText(NAME))).toBeVisible();
    await tap(words.next);
    expect(await heading(words.agent.intro)).toHaveFocus();
    await tap(words.next);
    await tap(words.agent.confirm(LARGE.name));
    await heading(words.agent.linked(LARGE.name));

    await tap(words.next);

    expect(await heading(words.intake)).toHaveFocus();
  });

  it("Skip marks each part for later, and the end opens To-dos and saves it", async () => {
    const { server, tap } = open({ agent: linkedServer() });
    await heading(words.intake);
    await tap(words.skip);
    await heading(words.devices);
    expect(rail()).toEqual([
      "Brain. Done",
      "Linked agent. Done",
      `Intake. ${copy.states.stepLater}`,
      `Link a device. ${copy.states.stepCurrent}`,
    ]);
    await tap(words.skip);
    expect(await heading(words.end(NAME))).toBeVisible();
    expect(screen.getByText(words.endSome)).toBeVisible();

    await tap(words.open(NAME));

    expect(location.pathname).toBe(HOME);
    expect(server.setup).toEqual({ state: "done", skipped: ["intake", "devices"] });
  });

  it("a reload starts at the first part that is not done and not skipped", async () => {
    open({ setup: { state: "open", skipped: ["agent"] } });
    expect(await heading(words.intake)).toBeVisible();
  });

  it("the last page opens a part that was skipped, and comes back to the end", async () => {
    const { tap } = open({ setup: { state: "open", skipped: ["agent", "intake", "devices"] } });
    await heading(words.end(NAME));
    await tap(new RegExp(words.parts.agent));
    await tap(words.next);
    await tap(words.agent.confirm(LARGE.name));

    await tap(words.next);

    expect(await heading(words.end(NAME))).toBeVisible();
    expect(screen.queryByRole("button", { name: new RegExp(words.parts.agent) })).toBeNull();
    expect(screen.getByText(LARGE.name)).toBeVisible();
  });

  it("with all parts done, the last page shows each value and nothing to finish", async () => {
    open({ agent: linkedServer(), answers: 3, address: ADDRESS });
    expect(await heading(words.end(NAME))).toBeVisible();
    expect(screen.getByText(words.saved(3))).toBeVisible();
    expect(screen.getByText(ADDRESS)).toBeVisible();
    expect(screen.queryByText(words.endSome)).toBeNull();
  });

  it("a stopped home server says so, and Try again opens Welcome", async () => {
    const { server, tap } = open({ away: true });
    expect(await screen.findByText(copy.common.noServer)).toBeVisible();
    server.away = false;

    await tap(copy.common.tryAgain);

    expect(await heading(words.welcome)).toBeVisible();
  });

  it("on another device, the address goes to To-dos", async () => {
    document.querySelector('meta[name="brain-local"]')?.remove();
    open();
    await vi.waitFor(() => expect(location.pathname).toBe(HOME));
  });
});

describe("when the app opens on the home server", () => {
  it.each<[string, SetupChoice | undefined, string, string]>([
    ["a new brain opens the first setup", OPEN, HOME, "/setup"],
    ["a brain that finished it stays on To-dos", { ...OPEN, state: "done" }, HOME, HOME],
    ["an old brain with no value stays on To-dos", undefined, HOME, HOME],
    ["a new brain keeps another address", OPEN, "/settings/server", "/settings/server"],
  ])("%s", async (_name, setup, from, to) => {
    open({ setup }, from);
    await openSetupFirst();
    expect(location.pathname).toBe(to);
  });
});
