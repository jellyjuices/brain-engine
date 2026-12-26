import { useState } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import { EDITOR_WORDS, KINDS, SAMPLES, type EditorKind } from "./editor-data.ts";
import { EditorPageE1 } from "./editor-e1-page.tsx";
import { EditorSheetE2 } from "./editor-e2-row.tsx";
import styles from "./editor-mock.module.css";

export function EditorScenario({ start }: { start: EditorKind }) {
  const [kind, setKind] = useState(start);
  const sample = SAMPLES[kind];
  return (
    <main className={styles.frame}>
      <p className={styles.label}>{EDITOR_WORDS[sample.editor]}</p>
      <ViewTabs
        views={KINDS}
        value={kind}
        onValueChange={(next) => setKind(next as EditorKind)}
        label={EDITOR_WORDS.scenario}
      />
      <div key={kind} className={styles.screen}>
        {sample.editor === "page" ? (
          <EditorPageE1 sample={sample} />
        ) : (
          <EditorSheetE2 sample={sample} />
        )}
      </div>
      <Toasts />
    </main>
  );
}
