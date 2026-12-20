import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { AskComposer } from "@/components/ask-composer/ask-composer.tsx";
import { AskTurn } from "@/components/ask-answer/ask-turn.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { useHelperState } from "@/hooks/use-helper-state.ts";
import { back, go } from "@/lib/platform/router.ts";
import { copy } from "@/content/index.ts";
import styles from "./ask.module.css";

function moved(change: () => void) {
  if (!document.startViewTransition) {
    change();
    return;
  }
  document.startViewTransition(() => flushSync(change));
}

export function AskScreen() {
  const [asked, setAsked] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const helper = useHelperState();

  useEffect(() => {
    if (helper === null || helper === "on") return;
    toast(copy.ask.askOff, { tone: "error" });
    go("/find");
  }, [helper]);

  function send() {
    const question = draft.trim();
    moved(() => {
      setAsked((list) => [...list, question]);
      setDraft("");
    });
  }

  const composer = <AskComposer value={draft} busy={busy} onChange={setDraft} onSend={send} />;

  return (
    <>
      <PageHeader title={copy.ask.title} onBack={() => back()} />
      <div className={styles.screen}>
        {asked.length === 0 ? (
          <div className={styles.centre}>{composer}</div>
        ) : (
          <>
            {asked.map((question, i) => (
              <AskTurn key={i} question={question} onBusy={setBusy} />
            ))}
            <div className={styles.dock}>{composer}</div>
          </>
        )}
      </div>
    </>
  );
}
