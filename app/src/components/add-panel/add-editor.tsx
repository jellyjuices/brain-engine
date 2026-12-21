import {
  useEffect,
  useImperativeHandle,
  useRef,
  type MutableRefObject,
  type ReactNode,
  type Ref,
  type RefObject,
} from "react";
import { createPortal } from "react-dom";
import { TagChevronIcon } from "@phosphor-icons/react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { RecordArea } from "@/components/voice-recorder/record-area.tsx";
import { RecordTools } from "@/components/voice-recorder/record-tools.tsx";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { AddToolbar } from "./add-toolbar.tsx";
import { AddExpandButton } from "./add-expand-button.tsx";
import { AddChips } from "./add-chips.tsx";
import { AddDrawer } from "./add-drawer.tsx";
import { AddToolbarButton } from "./add-toolbar-button.tsx";
import { PriorityPicker } from "./priority-picker.tsx";
import type { AddDraft } from "./add-draft.ts";
import { focusAtEnd } from "./focus-end.ts";
import { toolPressed } from "./tool-pressed.ts";
import { useAddBox } from "./use-add-box.ts";
import { useAddHomes } from "./use-add-homes.ts";
import { useAddPriority } from "./use-add-priority.ts";
import type { AddKind, Saved } from "./use-add-text.ts";
import { isRecording, useVoice, type VoiceState } from "./use-voice.ts";
import { VoiceButton } from "./voice-button.tsx";
import { type PriorityPick } from "@/lib/notes/priority.ts";
import type { Priority } from "@shared/line/index.ts";
import { copy } from "@/content/index.ts";

export interface EditorSaved extends Saved {
  home: Suggestion | null;
  priority?: Priority;
  recording?: Blob;
}

type Speech = ReturnType<typeof useVoice>;

function recordStep(state: VoiceState) {
  if (isRecording(state) || state === "working") return state;
  return null;
}

function recordAreaFor(speech: Speech) {
  const step = recordStep(speech.state);
  if (!step) return null;
  return (
    <RecordArea step={step} seconds={speech.seconds} wave={speech.wave} words={speech.words} />
  );
}

function savedExtras(kind: AddKind, priority: PriorityPick, audio: Blob | null) {
  if (kind === "todo") return priority === "normal" ? {} : { priority };
  return audio ? { recording: audio } : {};
}

function toolsFor(speech: Speech, bar: ReactNode) {
  if (!isRecording(speech.state)) return bar;
  return (
    <RecordTools
      paused={speech.state === "paused"}
      onPause={speech.pause}
      canPlay={speech.canPlay}
      playing={speech.playing}
      onPlay={speech.play}
    />
  );
}

function useVoiceReport(
  speech: Speech,
  box: RefObject<HTMLDivElement | null>,
  onVoice: (step: VoiceState) => void,
  finishVoiceRef: MutableRefObject<() => void>,
) {
  const before = useRef(speech.state);
  useEffect(() => {
    if (before.current === "working" && speech.state === "rest") focusAtEnd(box.current);
    before.current = speech.state;
  }, [speech.state, box]);
  useEffect(() => {
    finishVoiceRef.current = speech.toggle;
  });
  useEffect(() => {
    onVoice(speech.state);
    return () => onVoice("rest");
  }, [speech.state, onVoice]);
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
  const { home, setHome, shown } = useAddHomes(kind, words.text);
  const priority = useAddPriority(when.close);
  const speech = useVoice(voice, (said) => words.insert({ text: said }));
  useVoiceReport(speech, box, onVoice, finishVoiceRef);
  useImperativeHandle(reader, () => () => ({
    ...words.saved(),
    home,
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
      extra={
        kind === "todo" ? (
          <AddToolbarButton
            icon={TagChevronIcon}
            label={copy.priority.title}
            pressed={priority.open || priority.value !== "normal"}
            onClick={priority.toggle}
          />
        ) : undefined
      }
      end={
        kind === "journal" ? (
          <>
            <VoiceButton voice={speech} />
            <AddExpandButton full={full} onToggle={onToggleFull} />
          </>
        ) : undefined
      }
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
          picked={home?.key ?? null}
          onPick={setHome}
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
