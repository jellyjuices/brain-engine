import { readFileSync } from "node:fs";
import { join } from "node:path";
import { configDir } from "../core/home.ts";
import { writePrivate } from "../core/private-file.ts";
import type { OnlinePart, OnlinePartState, OnlineState } from "../interface/api-types-online.ts";
import { ONLINE_OUTSIDE } from "./outside.ts";

export const signInParts = (open: OnlinePartState, finish: OnlinePartState): OnlinePart[] => [
  { id: "open", state: open },
  { id: "finish", state: finish },
];

const onlineFile = () => join(configDir(), "online.json");
const notStarted = (): OnlineState => ({ step: "signIn", parts: signInParts("waiting", "waiting") });

let isRunning = false;

function savedState(): OnlineState {
  try {
    const saved = JSON.parse(readFileSync(onlineFile(), "utf8")) as OnlineState | null;
    return Array.isArray(saved?.parts) ? saved : notStarted();
  } catch {
    return notStarted();
  }
}

function afterRestart(state: OnlineState): OnlineState {
  if (!state.parts.some((part) => part.state === "working")) return state;
  const parts = state.parts.map((part) => (part.state === "working" ? { ...part, state: "failed" as const } : part));
  return { ...state, parts, problem: "failed" };
}

export function readOnline(): OnlineState {
  const state = savedState();
  return isRunning ? state : afterRestart(state);
}

export function saveOnline(change: Partial<OnlineState>): void {
  writePrivate(onlineFile(), `${JSON.stringify({ ...savedState(), ...change }, null, 2)}\n`);
}

async function finish(work: () => Promise<void>): Promise<void> {
  try {
    await work();
  } catch (err) {
    ONLINE_OUTSIDE.log(`The online setup stopped: ${(err as Error).message}`);
  } finally {
    isRunning = false;
  }
}

export function startRun(first: Partial<OnlineState>, work: () => Promise<void>): OnlineState {
  if (isRunning) return readOnline();
  saveOnline(first);
  isRunning = true;
  void finish(work);
  return savedState();
}
