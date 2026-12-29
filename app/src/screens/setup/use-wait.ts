import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import type { WaitResult } from "@/lib/sync/wait-for.ts";

export type WaitStatus = "idle" | "waiting" | "silent";

export function useWait() {
  const [status, setStatus] = useState<WaitStatus>("idle");
  const wait = useRef<AbortController>(undefined);

  useEffect(() => () => wait.current?.abort(), []);

  function fail(text: string) {
    setStatus("idle");
    toast(text, { tone: "error" });
  }

  async function run(look: (signal: AbortSignal) => Promise<WaitResult>, onFound: () => void) {
    const own = new AbortController();
    wait.current = own;
    setStatus("waiting");
    const answer = await look(own.signal);
    if (own.signal.aborted) return;
    if (answer === "offline") return fail(copy.common.noServer);
    if (answer === "silent") return setStatus("silent");
    onFound();
  }

  return { status, run, fail };
}
