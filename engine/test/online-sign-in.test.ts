import { test, type TestContext } from "node:test";
import assert from "node:assert/strict";
import { readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";
import { type Api, apiFor, TOKEN } from "./api-helpers.ts";
import { TEST_CONFIG } from "./fixture.ts";
import type { OnlineState } from "../src/interface/api-types-online.ts";
import { issueAgentToken } from "../src/interface/server-agent.ts";
import { LOCAL_COOKIE, localSecret } from "../src/interface/server-auth.ts";
import { type CommandResult, ONLINE_OUTSIDE } from "../src/online/outside.ts";

delete process.env.CLAUDECODE;
delete process.env.CLAUDE_CODE_ENTRYPOINT;

const FILE = join(TEST_CONFIG, "online.json");
const WEB_ENV = join(TEST_CONFIG, "web.env");
const COOKIE = { Cookie: `${LOCAL_COOKIE}=${localSecret(TOKEN)}` };
const HOME = { id: "acc-home", name: "Sample home" };
const WORK = { id: "acc-work", name: "Sample work" };
const TWO_MINUTES = 120_000;

const good = (out = ""): CommandResult => ({ ok: true, out, err: "" });
const bad = (err: string): CommandResult => ({ ok: false, out: "", err });
const SIGNED_OUT: CommandResult = { ok: false, out: `{"loggedIn":false}`, err: "" };
const signedIn = (...accounts: object[]) => good(JSON.stringify({ loggedIn: true, email: "sam@example.com", accounts }));
const DENIED = bad("Error: Consent denied.");
const TIMED_OUT = bad("Timed out waiting for authorization code, please try again.");

interface World {
  who: CommandResult[];
  login?: (CommandResult | Promise<CommandResult>)[];
  network?: boolean[];
  webEnv?: string;
}

function fakeCloudflare(t: TestContext, { who, login = [], network = [], webEnv = "" }: World): string[] {
  const calls: string[] = [];
  const realRun = ONLINE_OUTSIDE.run;
  rmSync(FILE, { force: true });
  writeFileSync(WEB_ENV, webEnv);
  t.mock.timers.enable({ apis: ["Date"], now: Date.parse("2026-11-05T09:00:00Z") });
  t.mock.method(ONLINE_OUTSIDE, "log", () => {});
  t.mock.method(ONLINE_OUTSIDE, "fetch", async () => {
    if (network.shift() === false) throw new TypeError("fetch failed");
    return new Response();
  });
  t.mock.method(ONLINE_OUTSIDE, "run", async (cmd: string, args: string[], limitMs: number) => {
    if (basename(args[0]) === "refuse-under-agent.mjs") return realRun(cmd, args, limitMs);
    const isLogin = args[1] === "login";
    calls.push(isLogin ? `login ${limitMs / 1000} s` : args.slice(1).join(" "));
    const answer = await (isLogin ? login : who).shift();
    if (answer === TIMED_OUT) t.mock.timers.tick(TWO_MINUTES);
    return answer ?? bad("a test must not run this");
  });
  return calls;
}

const post = (api: Api, headers: Record<string, string> = COOKIE) => fetch(`${api.base}/api/online/sign-in`, { method: "POST", headers: { Origin: api.base, ...headers } });
const get = (api: Api, headers: Record<string, string> = COOKIE) => fetch(`${api.base}/api/online`, { headers });
const stateOf = async (res: Promise<Response>) => (await (await res).json()) as OnlineState;

async function ended(api: Api): Promise<OnlineState> {
  const state = await stateOf(get(api));
  return state.parts.some((part) => part.state === "working") ? ended(api) : state;
}

const stateWith = (open: string, finish: string, rest: object = {}) => ({ step: "signIn", parts: [{ id: "open", state: open }, { id: "finish", state: finish }], ...rest });
const DONE = stateWith("done", "done", { account: HOME });
const FAILED = stateWith("done", "failed", { problem: "failed" });
const OFFLINE = stateWith("failed", "waiting", { problem: "offline" });
const WHO = "whoami --json";

const ENDS: [string, World, object, string[]][] = [
  ["a first sign-in saves the account", { who: [SIGNED_OUT, signedIn(HOME)], login: [good()] }, DONE, [WHO, "login 300 s", WHO]],
  ["a sign-in that is there already opens no browser", { who: [signedIn(HOME)] }, DONE, [WHO]],
  ["a refused sign-in fails at once", { who: [SIGNED_OUT], login: [DENIED] }, FAILED, [WHO, "login 300 s"]],
  ["a closed browser page fails after 5 minutes", { who: [SIGNED_OUT], login: [TIMED_OUT, TIMED_OUT, TIMED_OUT] }, FAILED, [WHO, "login 300 s", "login 180 s", "login 60 s"]],
  ["no network opens no browser", { who: [SIGNED_OUT], network: [false] }, OFFLINE, [WHO]],
  ["a network that stops during the sign-in is offline", { who: [SIGNED_OUT], login: [DENIED], network: [true, false] }, OFFLINE, [WHO, "login 300 s"]],
  ["two accounts with no CF_ACCOUNT_ID stop and say so", { who: [signedIn(WORK, HOME)] }, stateWith("done", "failed", { problem: "accounts" }), [WHO]],
  ["two accounts use CF_ACCOUNT_ID", { who: [signedIn(WORK, HOME)], webEnv: `CF_ACCOUNT_ID=${HOME.id}\n` }, DONE, [WHO]],
];

for (const [name, world, want, wantCalls] of ENDS) {
  test(`sign-in: ${name}`, async (t) => {
    const calls = fakeCloudflare(t, world);
    const api = await apiFor(t);
    assert.equal((await post(api)).status, 200);
    assert.deepEqual([await ended(api), calls], [want, wantCalls]);
    assert.deepEqual([JSON.parse(readFileSync(FILE, "utf8")), statSync(FILE).mode & 0o777], [want, 0o600]);
  });
}

test("a second start during the sign-in gives the same run", async (t) => {
  let endLogin = (_: CommandResult) => {};
  const login = new Promise<CommandResult>((resolve) => (endLogin = resolve));
  const calls = fakeCloudflare(t, { who: [SIGNED_OUT, signedIn(HOME)], login: [login] });
  const api = await apiFor(t);
  const starts = await Promise.all([post(api), post(api)]);
  const third = await stateOf(post(api));
  assert.deepEqual([starts.map((res) => res.status), third], [[200, 200], stateWith("done", "working")]);
  endLogin(good());
  assert.deepEqual([await ended(api), calls], [DONE, [WHO, "login 300 s", WHO]]);
});

test("a sign-in that a restart cut off shows as failed, and a new start works", async (t) => {
  fakeCloudflare(t, { who: [signedIn(HOME)] });
  const api = await apiFor(t);
  writeFileSync(FILE, JSON.stringify(stateWith("done", "working")));
  assert.deepEqual(await stateOf(get(api)), FAILED);
  await post(api);
  assert.deepEqual(await ended(api), DONE);
});

test("the agent token, the Worker and a server under an AI agent get 403 and start nothing", async (t) => {
  const calls = fakeCloudflare(t, { who: [] });
  const api = await apiFor(t);
  const agent = { Authorization: `Bearer ${issueAgentToken(api.agentFile)}` };
  const worker = { Authorization: `Bearer ${TOKEN}` };
  const seen = await Promise.all([post(api, agent), post(api, worker), get(api, agent), get(api, worker)]);
  t.after(() => delete process.env.CLAUDECODE);
  process.env.CLAUDECODE = "1";
  const underAgent = await post(api);
  assert.deepEqual([[...seen, underAgent].map((res) => res.status), calls], [[403, 403, 403, 403, 403], []]);
  assert.match(await underAgent.text(), /AI agent started Brain/);
});
