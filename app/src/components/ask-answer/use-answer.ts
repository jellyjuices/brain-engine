import { useCallback, useEffect, useRef, useState } from "react";
import { answerSources } from "@/lib/notes/answer-sources.ts";
import type { AskLine } from "@/lib/notes/server-search.ts";
import { readAskAnswer, type AnswerState, type Started } from "@/lib/sync/ask-api.ts";

export type AnswerView =
  | { state: "idle" }
  | { state: "working" }
  | { state: "answer"; answer: string; sources: AskLine[] }
  | { state: "none" }
  | { state: "failed" };

type Start = () => Promise<Started>;

const POLL_MS = 2000;
const MAX_READS = 95;
const MAX_MISSES = 3;
const FAILED: AnswerView = { state: "failed" };

function viewOf(reply: AnswerState, lines: AskLine[] | undefined): AnswerView {
  if (reply.state !== "done") return FAILED;
  if (!reply.cites?.length) return { state: "none" };
  const answer = reply.answer ?? "";
  if (!lines) return { state: "answer", answer, sources: [] };
  const sources = answerSources(reply.cites, lines);
  return sources ? { state: "answer", answer, sources } : FAILED;
}

async function waitForReply(
  id: string,
  wait: () => Promise<void>,
  alive: () => boolean,
): Promise<AnswerState | null> {
  let misses = 0;
  for (let reads = 0; reads < MAX_READS && misses < MAX_MISSES; reads += 1) {
    await wait();
    if (!alive()) return null;
    const reply = await readAskAnswer(id);
    if (reply && reply.state !== "working") return reply;
    misses = reply ? 0 : misses + 1;
  }
  return null;
}

export function useAnswer() {
  const [view, setView] = useState<AnswerView>({ state: "idle" });
  const generation = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const lastStart = useRef<Start | null>(null);

  const stop = useCallback(() => {
    generation.current += 1;
    clearTimeout(timer.current);
  }, []);

  useEffect(() => stop, [stop]);

  const wait = useCallback(
    () =>
      new Promise<void>((resolve) => {
        timer.current = setTimeout(resolve, POLL_MS);
      }),
    [],
  );

  const settle = useCallback(
    async (start: Start, alive: () => boolean): Promise<AnswerView> => {
      const started = await start();
      if (started === "none") return { state: "none" };
      if (started === null) return FAILED;
      const reply = await waitForReply(started.id, wait, alive);
      return reply ? viewOf(reply, started.lines) : FAILED;
    },
    [wait],
  );

  const run = useCallback(
    async (start: Start) => {
      stop();
      const mine = generation.current;
      function alive() {
        return generation.current === mine;
      }
      lastStart.current = start;
      setView({ state: "working" });
      const next = await settle(start, alive);
      if (alive()) setView(next);
    },
    [stop, settle],
  );

  const retry = useCallback(async () => {
    if (lastStart.current) await run(lastStart.current);
  }, [run]);

  const reset = useCallback(() => {
    stop();
    setView({ state: "idle" });
  }, [stop]);

  return { view, run, retry, reset };
}
