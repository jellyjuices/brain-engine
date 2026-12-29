import { failureText, linkApp, waitForCall, type LinkedAgent } from "@/lib/sync/agent-api.ts";
import { useWait } from "../use-wait.ts";

export function useClaudeCheck(onLinked: (agent: LinkedAgent) => void) {
  const { status, run, fail } = useWait();

  async function link() {
    const res = await linkApp("claude");
    if (res.ok) return onLinked(res.data);
    fail(failureText(res));
  }

  function start(lastCall: string | null) {
    void run(
      (signal) => waitForCall(lastCall, signal),
      () => void link(),
    );
  }

  return { status, start };
}
