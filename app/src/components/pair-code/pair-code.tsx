import { useState } from "react";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useOnline } from "@/hooks/use-online.ts";
import { LiveCode } from "./live-code.tsx";

export function PairCode() {
  const online = useOnline();
  const [attempt, setAttempt] = useState(0);

  if (!online) {
    return (
      <EmptyState
        kind="offline"
        body={copy.devices.offlineBody}
        onRetry={() => toast(copy.states.stillOffline, { tone: "offline" })}
      />
    );
  }

  return <LiveCode key={attempt} onRetry={() => setAttempt((n) => n + 1)} />;
}
