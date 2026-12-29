import type { Loaded } from "./loaded.ts";

const POLL_MS = 2000;
const POLLS = 60;

export type WaitResult = "found" | "silent" | "offline";

export async function waitFor<T>(
  read: () => Promise<Loaded<T>>,
  isFound: (data: T) => boolean,
  signal: AbortSignal,
): Promise<WaitResult> {
  let answer: Loaded<T> = { kind: "loading" };
  for (let left = POLLS; left > 0 && !signal.aborted; left -= 1) {
    answer = await read();
    if (answer.kind === "ready" && isFound(answer.data)) return "found";
    await new Promise((done) => setTimeout(done, POLL_MS));
  }
  return answer.kind === "offline" ? "offline" : "silent";
}
