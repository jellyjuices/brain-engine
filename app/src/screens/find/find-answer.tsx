import { useEffect } from "react";
import { useAnswer } from "@/components/ask-answer/use-answer.ts";
import { AskAnswer } from "@/components/ask-answer/ask-answer.tsx";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { startAskAnswer } from "@/lib/sync/ask-api.ts";
import type { RemoteSearch } from "@/lib/notes/server-search.ts";
import { copy } from "@/content/index.ts";
import styles from "./find.module.css";

export function FindAnswer({ q, remote }: { q: string; remote: RemoteSearch | null }) {
  const helper = useHelperState();
  const { view, run, retry, reset } = useAnswer();
  const lines = remote?.q === q && Array.isArray(remote.lines) ? remote.lines : null;
  const on = helper === "on";

  useEffect(() => {
    reset();
  }, [q, reset]);

  useEffect(() => {
    if (on && lines) void run(() => startAskAnswer(q, lines));
  }, [q, on, lines, run]);

  if (helper === null) return null;
  if (helper !== "on") return <p className={styles.off}>{copy.ask.searchOff}</p>;
  const shown = view.state === "idle" ? { state: "working" as const } : view;
  return <AskAnswer view={shown} onRetry={retry} />;
}
