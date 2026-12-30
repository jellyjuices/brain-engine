import { CheckSquareIcon } from "@/components/icons/phosphor/index.ts";
import type { ReactNode } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AudioPlayer } from "@/components/audio-player/audio-player.tsx";
import { Button } from "@/components/button/button.tsx";
import { TextToolbar } from "@/components/live-input/text-toolbar.tsx";
import type { TextBox } from "@/components/live-input/use-note-text.ts";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { PropertyList } from "@/components/property-list/property-list.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { copy } from "@/content/index.ts";
import { todoText } from "@/lib/notes/insert.ts";
import type { Property } from "@/lib/notes/properties.ts";
import styles from "./note.module.css";

export interface EditPageProps<Id extends string> {
  kind: string;
  saveState: keyof typeof copy.notes.saveState;
  title: string;
  titleHint?: string;
  onRename?: (title: string) => void;
  onTitleInput?: (title: string) => void;
  onClose: () => void;
  properties: Property<Id>[];
  onOpen: (id: Id) => void;
  recording?: string;
  text: TextBox;
  hint: string;
  onTodo?: () => void;
  ownTool?: ReactNode;
  children?: ReactNode;
}

export function EditPage<Id extends string>({
  kind,
  saveState,
  title,
  titleHint,
  onRename,
  onTitleInput,
  onClose,
  properties,
  onOpen,
  recording,
  text,
  hint,
  onTodo,
  ownTool,
  children,
}: EditPageProps<Id>) {
  return (
    <>
      <PageHeader
        kicker={kind}
        saveState={copy.notes.saveState[saveState]}
        title={title}
        titleLabel={copy.notes.editTitle}
        titleHint={titleHint}
        onRename={onRename}
        onTitleInput={onTitleInput}
        onBack={onClose}
        action={
          <Button size="sm" onClick={onClose}>
            {copy.common.done}
          </Button>
        }
      />
      <div className={styles.editPage}>
        <PropertyList properties={properties} onOpen={onOpen} />
        {children}
        <section className={styles.editBody}>
          {recording ? (
            <AudioPlayer path={recording} title={copy.voice.recording}>
              <div className={styles.transcript}>
                <SectionHeader size="sm" title={copy.voice.transcript} />
              </div>
            </AudioPlayer>
          ) : (
            <SectionHeader size="sm" title={copy.notes.notes} />
          )}
          <AddInput
            ref={text.box}
            variant="secondary"
            words={{ label: copy.notes.editNote, hint }}
            {...text.words.events}
          />
        </section>
      </div>
      <TextToolbar
        text={text}
        className={styles.editTools}
        end={
          <>
            <ToolbarButton
              icon={CheckSquareIcon}
              label={copy.notes.insertTodo}
              onClick={onTodo ?? (() => text.words.insert(todoText()))}
            />
            {ownTool}
          </>
        }
      />
    </>
  );
}
