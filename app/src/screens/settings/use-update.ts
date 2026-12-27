import { useEffect, useRef, useState } from "react";
import { toast } from "@/components/toast/toast-store.ts";
import { useOnline } from "@/hooks/use-online.ts";
import { usePoll } from "@/hooks/use-poll.ts";
import { useSyncState } from "@/hooks/use-sync-state.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import {
  checkForUpdate,
  fetchUpdate,
  retryAppUpdate,
  startUpdate,
  type UpdateRead,
  type UpdateSent,
  type UpdateStep,
} from "@/lib/sync/update-api.ts";
import { homeView } from "@/lib/sync/update-view.ts";

export const RUN_POLL_MS = 3000;

function isRunning(loaded: Loaded<UpdateRead>): boolean {
  return loaded.kind === "ready" && homeView(loaded.data).kind === "running";
}

export function useUpdate() {
  const online = useOnline();
  const { offline } = useSyncState();
  const [loaded, setLoaded] = useState<Loaded<UpdateRead>>({ kind: "loading" });
  const [starting, setStarting] = useState<{ to: string; step: UpdateStep } | null>(null);
  const [checking, setChecking] = useState(false);
  const [checkProblem, setCheckProblem] = useState<string>();
  const newest = useRef(0);
  const asking = useRef(false);

  async function settle<T>(ask: Promise<T>, loadedOf: (answer: T) => Loaded<UpdateRead>) {
    const turn = ++newest.current;
    const answer = await ask;
    if (turn === newest.current) setLoaded(loadedOf(answer));
    return answer;
  }

  async function load() {
    asking.current = true;
    const answer = await settle(fetchUpdate(), (next) => next);
    asking.current = false;
    return answer;
  }

  function askAgain() {
    if (document.visibilityState === "visible" && !asking.current) return load();
  }

  useEffect(() => {
    void load();
  }, [online, offline]);
  usePoll(askAgain, RUN_POLL_MS, isRunning(loaded));

  async function start(to: string, step: UpdateStep, send: () => Promise<UpdateSent>) {
    setStarting({ to, step });
    const sent = await settle(send(), (answer) => answer.loaded);
    setStarting(null);
    if (sent.problem && sent.loaded.kind === "ready" && !isRunning(sent.loaded))
      toast(sent.problem, { tone: "error" });
  }

  async function check() {
    setChecking(true);
    setCheckProblem(undefined);
    const sent = await settle(checkForUpdate(), (answer) => answer.loaded);
    setChecking(false);
    setCheckProblem(sent.loaded.kind === "ready" ? sent.problem : undefined);
  }

  function retry() {
    setLoaded({ kind: "loading" });
    void load();
  }

  function markAway() {
    newest.current += 1;
    setLoaded({ kind: "offline" });
  }

  return {
    loaded,
    starting,
    checking,
    checkProblem,
    retry,
    ask: load,
    markAway,
    check: () => void check(),
    update: (version: string) => void start(version, "download", () => startUpdate(version)),
    retryApp: (version: string) => void start(version, "app", retryAppUpdate),
  };
}

export type UpdateState = ReturnType<typeof useUpdate>;
