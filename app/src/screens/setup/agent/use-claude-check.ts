import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { failureText, linkApp, waitForCall, type LinkedAgent } from "@/lib/sync/agent-api.ts";

export function useClaudeCheck(onLinked: (agent: LinkedAgent) => void) {
  const [status, setStatus] = useState<"idle" | "waiting" | "silent">("idle");
  const wait = useRef<AbortController>(undefined);

  useEffect(() => () => wait.current?.abort(), []);

  function fail(text: string) {
    setStatus("idle");
    toast(text, { tone: "error" });
  }

  async function run(lastCall: string | null) {
    const own = new AbortController();
    wait.current = own;
    setStatus("waiting");
    const answer = await waitForCall(lastCall, own.signal);
    if (own.signal.aborted) return;
    if (answer === "offline") return fail(copy.common.noServer);
    if (answer === "silent") return setStatus("silent");
    const res = await linkApp("claude");
    if (res.ok) return onLinked(res.data);
    fail(failureText(res));
  }

  return { status, start: (lastCall: string | null) => void run(lastCall) };
}
