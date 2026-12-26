import { CheckSquareIcon } from "@phosphor-icons/react";
import { useRef } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { AudioPlayer } from "@/components/audio-player/audio-player.tsx";
import { Button } from "@/components/button/button.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { copy } from "@/content/index.ts";
import { todoText } from "@/lib/notes/insert.ts";
import type { TargetDraft } from "@/lib/notes/target-draft.ts";
import {
  EDITOR_WORDS,
  type EditorLayout,
  type EditorSample,
  type FieldId,
  type SheetDraft,
} from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { EditorTargets, EditorTodos } from "./editor-goal-lists.tsx";
import { pickOnPage } from "./editor-pickers.tsx";
import { EditorProperties } from "./editor-properties.tsx";
import { useCaretAboveBar } from "./use-caret-above-bar.ts";
import { useMockBox, useMockSave } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

export interface PageDraft extends SheetDraft {
  todos?: SheetDraft[];
  targets: TargetDraft[];
}

export function PageForm({
  sample,
  draft,
  onChange,
  onClose,
}: {
  sample: EditorSample;
  layout?: EditorLayout;
  draft: PageDraft;
  onChange: (change: Partial<PageDraft>) => void;
  onClose: () => void;
}) {
  const save = useMockSave();
  const bar = useRef<HTMLDivElement>(null);
  useCaretAboveBar(bar);
  const { box, words, actions, pressed } = useMockBox({
    initial: draft.text,
    onText: (text) => change({ text }),
  });

  function change(next: Partial<PageDraft>) {
    onChange(next);
    save.touch();
  }

  async function openField(id: FieldId) {
    const picked = await pickOnPage(id, sample, draft.values);
    if (picked) change({ values: { ...draft.values, ...picked } });
  }

  return (
    <>
      <PageHeader
        kicker={`${sample.kindLabel} · ${copy.notes.saveState[save.state]}`}
        title={draft.title}
        titleLabel={copy.notes.editTitle}
        onRename={(title) => change({ title })}
        onBack={onClose}
        action={
          <Button size="sm" onClick={onClose}>
            {copy.common.done}
          </Button>
        }
      />
      <EditorProperties
        fields={sample.fields
          .filter((id) => id !== "tags")
          .map((id) => fieldView(id, draft.values))}
        onOpen={(id) => void openField(id)}
      />
      <EditorTargets targets={draft.targets} onChange={(targets) => change({ targets })} />
      <EditorTodos todos={draft.todos ?? []} onChange={(todos) => change({ todos })} />
      <section className={styles.body}>
        {sample.audio ? (
          <AudioPlayer path={sample.audio} title={copy.voice.recording}>
            <div className={styles.transcript}>
              <SectionHeader size="sm" title={EDITOR_WORDS.transcript} />
            </div>
          </AudioPlayer>
        ) : (
          <SectionHeader size="sm" title={copy.notes.notes} />
        )}
        <AddInput
          ref={box}
          variant="secondary"
          words={{ label: copy.notes.editNote, hint: sample.hint }}
          {...words.events}
        />
      </section>
      <div ref={bar} className={styles.bar}>
        <AddToolbar
          variant="secondary"
          actions={actions}
          pressed={pressed}
          drawer={<MentionDrawer mentions={words.mentions} />}
          end={
            <ToolbarButton
              icon={CheckSquareIcon}
              label={copy.notes.insertTodo}
              onClick={() => words.insert(todoText())}
            />
          }
        />
      </div>
    </>
  );
}
