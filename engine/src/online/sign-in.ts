import { envFileValue, webEnvPath } from "../core/home.ts";
import type { OnlineAccount, OnlineState } from "../interface/api-types-online.ts";
import { hasNetwork, ONLINE_OUTSIDE, wrangler } from "./outside.ts";
import { saveOnline, signInParts, startRun } from "./run.ts";

const SIGN_IN_LIMIT_MS = 5 * 60_000;
const ACCOUNT_LIMIT_MS = 60_000;
const WRANGLER_STOPPED_WAITING = /Timed out waiting for authorization/;

async function signedInAccounts(): Promise<OnlineAccount[] | undefined> {
  const { ok, out } = await wrangler(["whoami", "--json"], ACCOUNT_LIMIT_MS);
  if (!ok) return undefined;
  try {
    const { loggedIn, accounts } = JSON.parse(out) as { loggedIn?: boolean; accounts?: OnlineAccount[] };
    return loggedIn ? (accounts ?? []) : undefined;
  } catch {
    return undefined;
  }
}

async function logIn(): Promise<boolean> {
  const end = Date.now() + SIGN_IN_LIMIT_MS;
  for (let left = SIGN_IN_LIMIT_MS; left > 0; left = end - Date.now()) {
    const { ok, out, err } = await wrangler(["login"], left);
    if (ok) return true;
    if (WRANGLER_STOPPED_WAITING.test(out + err)) continue;
    ONLINE_OUTSIDE.log(`wrangler login failed\n${err.trim()}`);
    return false;
  }
  return false;
}

function pickAccount(accounts: OnlineAccount[]): OnlineAccount | undefined {
  if (accounts.length < 2) return accounts[0];
  const wanted = envFileValue(webEnvPath(), "CF_ACCOUNT_ID");
  return accounts.find((account) => account.id === wanted);
}

function finishWith(accounts: OnlineAccount[]): void {
  const account = pickAccount(accounts);
  if (account) return saveOnline({ parts: signInParts("done", "done"), account: { id: account.id, name: account.name } });
  saveOnline({ parts: signInParts("done", "failed"), problem: accounts.length ? "accounts" : "failed" });
}

const stopOffline = () => saveOnline({ parts: signInParts("failed", "waiting"), problem: "offline" });

async function signIn(): Promise<void> {
  const already = await signedInAccounts();
  if (already) return finishWith(already);
  if (!(await hasNetwork())) return stopOffline();
  saveOnline({ parts: signInParts("done", "working") });
  const accounts = (await logIn()) ? await signedInAccounts() : undefined;
  if (accounts) return finishWith(accounts);
  if (!(await hasNetwork())) return stopOffline();
  finishWith([]);
}

export function startSignIn(): OnlineState {
  return startRun({ step: "signIn", parts: signInParts("working", "waiting"), problem: undefined, account: undefined }, signIn);
}
