import "fake-indexeddb/auto";
import { cleanup, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { clearToasts, toastSnapshot } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { clearStore } from "@/lib/storage/store.ts";
import type { IntakeNext, IntakePhase, IntakeQuestion } from "@/lib/sync/intake.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { IntakeScreen } from "@/screens/intake/intake.tsx";
import { unlockTestVault } from "../../helpers.ts";
import { typeInto } from "../../live-box.ts";

const DUMP = { question: "What is on your plate at work?", stage: "work-dump" };
const WORK_DAY = {
  question: "Walk me through your last work day.",
  lens: "day",
  stage: "work-day",
};
const ENERGY = { question: "Which part of that day gave you energy?", lens: "day" };
const NOW = { question: "What three words say who you are?", lens: "now", stage: "now" };
const STORY = { question: "What are the chapters of your life?", lens: "story", stage: "story" };
const ANSWER = "Reply to Sam\nPlan the launch";

function phase(key: string, name: string, ...questions: IntakeQuestion[]): IntakePhase {
  return { key, name, questions };
}

function reply(body: unknown) {
  return new Response(JSON.stringify(body));
}

function serve(next: Partial<IntakeNext>) {
  const fetchMock = vi.fn(async (url: string, _init?: RequestInit) =>
    reply(url === "/api/intake/next" ? { threads: [], ...next } : { undo_id: "u1" }),
  );
  vi.stubGlobal("fetch", fetchMock);
  return {
    fetchMock,
    reads: () => fetchMock.mock.calls.filter(([url]) => url === "/api/intake/next").length,
    posted: (path: string) =>
      fetchMock.mock.calls
        .filter(([url]) => url === path)
        .map(([, init]) => JSON.parse(String(init?.body))),
  };
}

function openIntake() {
  render(<IntakeScreen />);
  return userEvent.setup({ delay: null });
}

function bar(name: string) {
  return screen.findByRole("progressbar", { name });
}

function asks({ question }: IntakeQuestion) {
  return screen.findByRole("heading", { name: question });
}

function tap(user: ReturnType<typeof userEvent.setup>, name: string) {
  return user.click(screen.getByRole("button", { name }));
}

async function answerQuestion(user: ReturnType<typeof userEvent.setup>) {
  typeInto(await screen.findByLabelText(copy.intake.answer), ANSWER);
  await tap(user, copy.intake.next);
}

beforeAll(unlockTestVault);

beforeEach(async () => {
  registerWrites();
  await clearStore();
});

afterEach(() => {
  cleanup();
  clearToasts();
  vi.unstubAllGlobals();
});

describe("intake phases", () => {
  it("shows the first phase with a question, and the next phase after its last answer with no new read", async () => {
    vi.stubGlobal("Summarizer", {
      availability: async () => "available",
      create: async () => ({ summarize: async () => "Short.", destroy: () => undefined }),
    });
    const server = serve({
      track: "work",
      tracks: {
        self: [phase("now", "Now", NOW)],
        work: [
          phase("work-map", "Work map"),
          phase("work-dump", "Work dump", DUMP),
          phase("work-day", "Work day", WORK_DAY),
        ],
      },
    });
    const user = openIntake();
    expect(await bar(copy.intake.phase("Work dump", 2, 3))).toHaveAttribute("aria-valuenow", "33");
    expect(screen.getByText("Work dump")).toBeVisible();
    await answerQuestion(user);
    await asks(WORK_DAY);
    expect(await bar(copy.intake.phase("Work day", 3, 3))).toBeVisible();
    expect(server.reads()).toBe(1);
    expect(server.posted("/api/intake/save")).toEqual([
      { ...DUMP, line: ANSWER, raw: ANSWER, by: "owner", client_id: expect.any(String) },
    ]);
    expect(toastSnapshot()[0]?.message).toBe(copy.sort.addedTo(copy.nav.inbox));
    await tap(user, copy.intake.skip);
    await screen.findByRole("heading", { name: copy.intake.covered.work });
    expect(server.posted("/api/intake/skip")).toEqual([
      { question: WORK_DAY.question, stage: WORK_DAY.stage },
    ]);
  });

  it("a reply with no tracks shows the saved questions and no bar", async () => {
    serve({ threads: [ENERGY] });
    openIntake();
    expect(await asks(ENERGY)).toBeVisible();
    expect(screen.queryByRole("progressbar")).toBeNull();
  });

  it("an answer that lost its signal goes again with the same client_id", async () => {
    const { fetchMock, posted } = serve({
      track: "work",
      tracks: { self: [phase("now", "Now", NOW)], work: [phase("work-day", "Work day", WORK_DAY)] },
    });
    const user = openIntake();
    await asks(WORK_DAY);
    fetchMock.mockRejectedValueOnce(new TypeError("offline"));
    await answerQuestion(user);
    await screen.findByRole("heading", { name: copy.intake.covered.work });
    await flush();
    const ids = posted("/api/intake/save").map((body) => body.client_id);
    expect(ids).toEqual([expect.any(String), ids[0]]);
  });
});

describe("the end of an intake track", () => {
  const tracks = {
    self: [phase("day", "A real day", ENERGY), phase("now", "Now", NOW)],
    work: [phase("work-day", "Work day", ENERGY)],
  };

  it("the button starts the life track at a question not asked yet, and sends the track", async () => {
    const server = serve({ track: "work", tracks });
    const user = openIntake();
    await answerQuestion(user);
    await screen.findByRole("heading", { name: copy.intake.covered.work });
    expect(await bar(copy.intake.allPhases(1))).toBeVisible();
    await tap(user, copy.intake.startOther.work);
    expect(await asks(NOW)).toBeVisible();
    await waitFor(() => expect(server.posted("/api/intake/track")).toEqual([{ track: "self" }]));
    await answerQuestion(user);
    expect(await screen.findByRole("heading", { name: copy.intake.coveredBoth })).toBeVisible();
    expect(server.reads()).toBe(1);
  });

  it("Done on the covered page sends the track too, and names the phase that comes next", async () => {
    const server = serve({ track: "work", tracks });
    const user = openIntake();
    await answerQuestion(user);
    await screen.findByRole("heading", { name: copy.intake.covered.work });
    await tap(user, copy.common.done);
    expect(screen.getByRole("heading", { name: copy.intake.saved(1) })).toBeVisible();
    expect(screen.getByText(copy.intake.startsHereAt("Now"))).toBeVisible();
    await waitFor(() => expect(server.posted("/api/intake/track")).toEqual([{ track: "self" }]));
  });

  it("after both tracks it goes on with the later life stages, also when the track is work", async () => {
    serve({
      track: "work",
      tracks: {
        self: [phase("now", "Now"), phase("story", "Story", STORY)],
        work: [phase("work-day", "Work day")],
      },
    });
    openIntake();
    expect(await asks(STORY)).toBeVisible();
  });
});
