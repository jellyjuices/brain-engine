import { useState } from "react";
import { Toasts } from "@/components/toast/toasts.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import {
  ALL_KINDS,
  EDITOR_WORDS,
  PAGE_KINDS,
  SAMPLES,
  type EditorKind,
  type EditorLayout,
} from "./editor-data.ts";
import { EditorPageE1 } from "./editor-e1-page.tsx";
import { EditorSheetE2 } from "./editor-e2-sheet.tsx";
import styles from "./editor-mock.module.css";

export function EditorScenario({
  start,
  layout = "rows",
}: {
  start: EditorKind;
  layout?: EditorLayout;
}) {
  const [kind, setKind] = useState(start);
  const sample = SAMPLES[kind];
  const isTiles = layout === "tiles";
  return (
    <main className={styles.frame}>
      <p className={styles.label}>{EDITOR_WORDS[isTiles ? "tiles" : sample.editor]}</p>
      <ViewTabs
        views={isTiles ? PAGE_KINDS : ALL_KINDS}
        value={kind}
        onValueChange={(next) => setKind(next as EditorKind)}
        label={EDITOR_WORDS.scenario}
      />
      <div key={kind} className={styles.screen}>
        {sample.editor === "page" ? (
          <EditorPageE1 sample={sample} layout={layout} />
        ) : (
          <EditorSheetE2 sample={sample} />
        )}
      </div>
      <Toasts />
    </main>
  );
}
