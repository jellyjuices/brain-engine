import { LOCAL } from "@/lib/storage/keys.ts";
import { UPDATE_STEPS, type UpdateRun, type UpdateStatus } from "@/lib/sync/update-api.ts";

const ANSWER_MS = 1200;
const STEP_MS = 3000;
const [MAJOR, MINOR] = __APP_VERSION__.split(".");

const OLD_VERSION = __APP_VERSION__;
export const NEW_VERSION = `${MAJOR}.${Number(MINOR) + 1}.0`;
const RELEASE_NOTES = `- Goals show each target with a box to tick.
- Today shows a birthday one week before the day.
- Find opens faster when you have many notes.
- A to-do you move keeps its date.`;

const STORAGE = { recordings: 640_000_000, files: 210_000_000, notes: 38_000_000 };

export interface StoryStart {
  status?: Partial<UpdateStatus>;
  answer?: "ready" | "never" | "offline" | "error";
  check?: "works" | "noAddress" | "fails";
}

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3_600_000).toISOString();
}

export function updateRun(run: Partial<UpdateRun>): UpdateRun {
  return { to: NEW_VERSION, step: "download", state: "running", ...run };
}

export const READY = { latest: NEW_VERSION, notes: RELEASE_NOTES, ready: true };
export const ON_NEW = { ...READY, current: NEW_VERSION, ready: false };

function runNow(first: number, startedAt: number): Partial<UpdateStatus> {
  const at = first + Math.floor((Date.now() - startedAt) / STEP_MS);
  const step = UPDATE_STEPS[at];
  if (step) return { run: updateRun({ step }) };
  const finished = new Date().toISOString();
  return { ...ON_NEW, run: updateRun({ step: "app", state: "done", finished }) };
}

function reply(status: number, body: unknown): Response {
  return new Response(JSON.stringify(body), { status });
}

async function afterWait(answer: () => Response): Promise<Response> {
  await new Promise((done) => setTimeout(done, ANSWER_MS));
  return answer();
}

function storyFetch(start: StoryStart, real: typeof fetch): typeof fetch {
  let status: UpdateStatus = {
    current: OLD_VERSION,
    latest: OLD_VERSION,
    checked: hoursAgo(2),
    ready: false,
    source: "release",
    ...start.status,
  };
  let live: { first: number; startedAt: number } | undefined;
  let answer = start.answer ?? "ready";

  function read(): Response {
    if (live) status = { ...status, ...runNow(live.first, live.startedAt) };
    if (status.run?.state !== "running") live = undefined;
    return reply(200, status);
  }

  function check(): Response {
    if (start.check === "noAddress") return reply(409, { error: "No release address is set." });
    const found = { ...READY, checked: new Date().toISOString(), checkFailed: undefined };
    status = { ...status, ...(start.check === "fails" ? { checkFailed: true } : found) };
    return reply(200, status);
  }

  function run(first: number): Response {
    live = { first, startedAt: Date.now() };
    return read();
  }

  function failOnce(): Response {
    window.setTimeout(() => (answer = "ready"), ANSWER_MS);
    return reply(500, { error: "Something went wrong" });
  }

  const reads: Record<typeof answer, () => Response | Promise<Response>> = {
    ready: read,
    error: failOnce,
    never: () => new Promise(() => undefined),
    offline: () => Promise.reject(new TypeError("offline")),
  };
  function readOr(body: unknown) {
    return answer === "ready" ? reply(200, body) : reads[answer]();
  }

  const routes: Record<string, () => Response | Promise<Response>> = {
    "GET /api/update": () => reads[answer](),
    "GET /api/storage": () => readOr(STORAGE),
    "GET /api/plugins": () => readOr({ plugins: [] }),
    "POST /api/restart": () => afterWait(() => reply(200, { restarting: true })),
    "POST /api/update/check": () => afterWait(check),
    "POST /api/update": () => afterWait(() => run(0)),
    "POST /api/update/app": () => afterWait(() => run(UPDATE_STEPS.indexOf("app"))),
  };

  return async (input, init) => {
    const route = routes[`${init?.method ?? "GET"} ${String(input)}`];
    return route ? route() : real(input, init);
  };
}

export function serveStory(start: StoryStart = {}) {
  return () => {
    const real = window.fetch;
    localStorage.removeItem(LOCAL.updateRun);
    window.fetch = storyFetch(start, real);
    return () => {
      window.fetch = real;
    };
  };
}
