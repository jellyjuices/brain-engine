import { useEffect, useRef } from "react";
import { AskTurn } from "@/components/ask-answer/ask-turn.tsx";
import { AskComposer } from "@/components/ask-composer/ask-composer.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { go } from "@/lib/platform/router.ts";
import { syncState } from "@/lib/sync/sync.ts";
import styles from "./ask.module.css";
import { useAskChat } from "./use-ask-chat.ts";

const FIND = "/find";

export function AskScreen() {
  const { asked, draft, setDraft, send, setBusy, busy } = useAskChat();
  const helper = useHelperState(busy);
  const lastTurn = useRef<HTMLDivElement>(null);
  const isOff = helper !== null && helper !== "on";

  useEffect(() => {
    if (!isOff) return;
    toast(syncState().offline ? copy.states.offlineTitle : copy.ask.askOff, { tone: "error" });
    go(FIND, true);
  }, [isOff]);

  useEffect(() => {
    lastTurn.current?.scrollIntoView?.({ block: "start" });
  }, [asked.length, busy]);

  return (
    <>
      <PageHeader title={copy.ask.title} fallback={FIND} />
      <div className={styles.page}>
        {asked.map((question, i) => (
          <div key={i} ref={i === asked.length - 1 ? lastTurn : undefined}>
            <AskTurn question={question} onBusy={(now) => setBusy(i, now)} />
          </div>
        ))}
        <div key="composer" className={asked.length ? styles.dock : styles.centre}>
          <AskComposer
            value={draft}
            busy={busy || helper !== "on"}
            onChange={setDraft}
            onSend={send}
          />
        </div>
      </div>
    </>
  );
}
