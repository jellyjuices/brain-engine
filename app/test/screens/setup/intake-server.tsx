import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { clearStore } from "@/lib/storage/store.ts";
import type { AgentRead } from "@/lib/sync/agent-api.ts";
import type { IntakePhase } from "@/lib/sync/intake.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { endScreenTest } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";
import { reply } from "../../shell/shell-setup.tsx";
import { renderSettings } from "../settings/render-settings.tsx";
import { fakeAgentServer } from "./agent-server.ts";

export const WORK = [
  "Walk me through your last work day.",
  "Who do you work with most?",
  "Which project takes most of your week?",
  "What do you want to do less of at work?",
];
export const LIFE = ["What three words say who you are?", "Who do you call with good news?"];

function phase(name: string, questions: string[]): IntakePhase {
  return { key: name, name, questions: questions.map((question) => ({ question })) };
}

export function fakeIntakeServer(agent: Partial<AgentRead> = {}) {
  const held = new Map<string, Promise<void>>();
  const server = Object.assign(fakeAgentServer(agent), {
    setup: { state: "open", skipped: agent.kind ? [] : ["agent"] } as const,
    questionsAway: false,
    saved: [] as string[],
    tracks: [] as string[],
    hold(path: string) {
      let release: (() => void) | undefined;
      held.set(path, new Promise((done) => (release = done)));
      return () => release?.();
    },
  });
  const others = globalThis.fetch;

  function waiting(questions: string[]) {
    return questions.filter((question) => !server.saved.includes(question));
  }

  function next() {
    if (server.questionsAway) throw new TypeError("offline");
    const self = [phase("Now", waiting(LIFE))];
    const work = [phase("Work day", waiting(WORK))];
    return reply(200, { threads: [], tracks: { self, work } });
  }

  const routes: Record<string, (body: Record<string, string>) => Response> = {
    "/api/intake/next": next,
    "/api/intake/save": ({ question }) => {
      server.saved.push(question!);
      return reply(200, { undo_id: `undo-${server.saved.length}` });
    },
    "/api/intake/skip": () => reply(200, {}),
    "/api/intake/track": ({ track }) => {
      server.tracks.push(track!);
      return reply(200, {});
    },
  };

  vi.stubGlobal("fetch", async (path: string, init?: RequestInit) => {
    const route = routes[path];
    await held.get(path);
    return route ? route(JSON.parse(String(init?.body ?? "{}"))) : others(path, init);
  });
  return server;
}

export async function startIntakeTest() {
  const mark = document.createElement("meta");
  mark.name = "brain-local";
  document.head.append(mark);
  registerWrites();
  await clearStore();
}

export async function endIntakeTest() {
  await endScreenTest();
  await clearStore();
  stopRouter();
  clearToasts();
  document.querySelector('meta[name="brain-local"]')?.remove();
}

export function openSetup() {
  renderSettings("/setup");
  const user = userEvent.setup({ delay: null });
  async function tap(name: string | RegExp) {
    await user.click(await screen.findByRole("button", { name }));
  }
  async function answer(question: string, text = "Mostly calls with the team.") {
    await heading(question);
    typeInto(await screen.findByLabelText(copy.intake.answer), text);
    await tap(copy.intake.next);
  }
  return { tap, answer };
}

export function heading(name: string) {
  return screen.findByRole("heading", { name });
}

export function intakeStep() {
  const rail = screen.getByRole("list", { name: copy.setup.rail });
  return within(rail).getAllByRole("listitem")[2]?.textContent;
}
