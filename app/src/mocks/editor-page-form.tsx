import { CheckSquareIcon } from "@phosphor-icons/react";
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
import type {
  EditorLayout,
  EditorSample,
  EditorTarget,
  EditorValues,
  FieldId,
} from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { pickOnPage } from "./editor-pickers.tsx";
import { EditorProperties } from "./editor-properties.tsx";
import { EditorTargets } from "./editor-targets.tsx";
import { useMockBox, useMockSave } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

export interface PageDraft {
  title: string;
  text: string;
  values: EditorValues;
  targets: EditorTarget[];
}

export function PageForm({
  sample,
  layout,
  draft,
  onChange,
  onClose,
}: {
  sample: EditorSample;
  layout: EditorLayout;
  draft: PageDraft;
  onChange: (change: Partial<PageDraft>) => void;
  onClose: () => void;
}) {
  const save = useMockSave();
  const { box, words, actions, pressed } = useMockBox({
    initial: draft.text,
    tags: draft.values.tags,
    onTags: (tags) => change({ values: { ...draft.values, tags } }),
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
        onRename={(title) => change({ title })}
        onBack={onClose}
        action={
          <Button size="sm" onClick={onClose}>
            {copy.common.done}
          </Button>
        }
      />
      <EditorProperties
        fields={sample.fields.map((id) => fieldView(id, draft.values))}
        layout={layout}
        onOpen={(id) => void openField(id)}
      />
      {draft.targets.length > 0 && (
        <EditorTargets targets={draft.targets} onChange={(targets) => change({ targets })} />
      )}
      <section className={styles.body}>
        {sample.audio ? (
          <AudioPlayer path={sample.audio} title={copy.voice.recording}>
            <div className={styles.transcript}>
              <SectionHeader size="sm" title={copy.voice.transcript} />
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
      <div className={styles.bar}>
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
