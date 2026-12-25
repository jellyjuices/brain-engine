import { useState } from "react";
import { AudioPlayer } from "@/components/audio-player/audio-player.tsx";
import { Button } from "@/components/button/button.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { EDITOR_WORDS, type EditorLayout, type EditorSample } from "./editor-data.ts";
import { PageForm, type PageDraft } from "./editor-page-form.tsx";
import styles from "./editor-mock.module.css";

export function EditorPageE1({ sample, layout }: { sample: EditorSample; layout: EditorLayout }) {
  const [editing, setEditing] = useState(true);
  const [draft, setDraft] = useState<PageDraft>({
    title: sample.title,
    text: sample.body,
    values: sample.values,
    targets: sample.targets ?? [],
  });

  if (editing)
    return (
      <PageForm
        sample={sample}
        layout={layout}
        draft={draft}
        onChange={(change) => setDraft((now) => ({ ...now, ...change }))}
        onClose={() => setEditing(false)}
      />
    );

  return (
    <>
      <PageHeader
        kicker={sample.kindLabel}
        title={draft.title}
        onBack={() => setEditing(true)}
        action={
          <Button size="sm" variant="outlined" onClick={() => setEditing(true)}>
            {copy.common.edit}
          </Button>
        }
      />
      <p className={styles.note}>{EDITOR_WORDS.saved(draft.title)}</p>
      {sample.audio && (
        <section>
          <AudioPlayer path={sample.audio} title={copy.voice.recording} />
        </section>
      )}
      <Markdown src={draft.text} path="mock/editor.md" />
    </>
  );
}
