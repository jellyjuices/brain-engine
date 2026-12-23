import { useImperativeHandle, type MutableRefObject, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AddInput } from "@/components/add-input/add-input.tsx";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { AddToolbar } from "./add-toolbar.tsx";
import { AddChips } from "./add-chips.tsx";
import { AddDrawer } from "./add-drawer.tsx";
import { priorityButton } from "./editor-slots.tsx";
import { PriorityPicker } from "./priority-picker.tsx";
import type { AddDraft } from "./add-draft.ts";
import {
  journalEnd,
  recordAreaFor,
  recordStep,
  toolsFor,
  useVoiceReport,
} from "./editor-voice.tsx";
import { toolPressed } from "./tool-pressed.ts";
import { useAddBox } from "./use-add-box.ts";
import { useAddHomes } from "./use-add-homes.ts";
import { useAddPriority } from "./use-add-priority.ts";
import type { AddKind, Saved } from "./use-add-text.ts";
import { useVoice, type VoiceState } from "./use-voice.ts";
import { type PriorityPick } from "@/lib/notes/priority.ts";
import type { Priority } from "@shared/line/index.ts";

export interface EditorSaved extends Saved {
  home: Suggestion | null;
  toward?: string;
  priority?: Priority;
  recording?: Blob;
}

function savedExtras(kind: AddKind, priority: PriorityPick, audio: Blob | null) {
  if (kind === "todo") return priority === "normal" ? {} : { priority };
  return audio ? { recording: audio } : {};
}

export function AddEditor({
  box,
  reader,
  kind,
  initial,
  about,
  full,
  host,
  showBar,
  voice = false,
  restored,
  onDraft,
  onToggleFull,
  onSubmit,
  onVoice,
  finishVoiceRef,
}: {
  box: RefObject<HTMLDivElement | null>;
  reader: Ref<() => EditorSaved>;
  kind: AddKind;
  initial?: string;
  about?: string;
  full: boolean;
  host: HTMLElement | null;
  showBar: boolean;
  voice?: boolean;
  restored: AddDraft | null;
  onDraft: (draft: AddDraft | null) => void;
  onToggleFull: () => void;
  onSubmit: () => void;
  onVoice: (step: VoiceState) => void;
  finishVoiceRef: MutableRefObject<() => void>;
}) {
  const words = useAddBox(box, kind, initial, onSubmit, restored, onDraft);
  const { mentions, when } = words;
  const { home, toward, shown, picked, toggle } = useAddHomes(
    kind,
    words.text,
    words.goal,
    words.setGoal,
  );
  const priority = useAddPriority(when.close);
  const speech = useVoice(voice, (said) => words.insert({ text: said }));
  useVoiceReport(speech, box, onVoice, finishVoiceRef);
  useImperativeHandle(reader, () => () => ({
    ...words.saved(),
    home,
    toward,
    ...savedExtras(kind, priority.value, speech.audio),
  }));

  const bar = (
    <AddToolbar
      list={kind === "journal"}
      actions={{
        ...words,
        tag: priority.closeBefore(words.tag),
        date: priority.closeBefore(words.date),
        link: priority.closeBefore(words.link),
      }}
      pressed={toolPressed(words, when.open)}
      drawer={
        priority.open ? (
          <PriorityPicker value={priority.value} onPick={priority.pick} />
        ) : (
          <AddDrawer mentions={mentions} when={when} journal={kind === "journal"} voice={speech} />
        )
      }
      extra={kind === "todo" ? priorityButton(priority) : undefined}
      end={kind === "journal" ? journalEnd(speech, full, onToggleFull) : undefined}
    />
  );

  return (
    <>
      {kind === "todo" && (
        <AddChips
          date={when.date}
          onClearDate={when.clear}
          priority={priority.value}
          onClearPriority={priority.clear}
          homes={shown}
          picked={picked}
          onToggle={toggle}
        />
      )}
      <AddInput
        ref={box}
        kind={kind}
        about={about}
        hidden={recordStep(speech.state) !== null}
        full={full}
        {...words.events}
        onInput={(e) => {
          priority.close();
          words.events.onInput(e);
        }}
      />
      {recordAreaFor(speech)}
      {host && showBar && createPortal(toolsFor(speech, bar), host)}
    </>
  );
}
