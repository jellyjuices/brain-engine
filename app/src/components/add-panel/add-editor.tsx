import { useImperativeHandle, useState, type Ref, type RefObject } from "react";
import { createPortal } from "react-dom";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import { homeGuesses } from "@/lib/notes/home-guess.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { AddToolbar } from "./add-toolbar.tsx";
import { AddExpandButton } from "./add-expand-button.tsx";
import { AddChips } from "./add-chips.tsx";
import { AddDrawer } from "./add-drawer.tsx";
import { AddToolbarButton } from "./add-toolbar-button.tsx";
import { PriorityPicker } from "./priority-picker.tsx";
import { toolPressed } from "./tool-pressed.ts";
import { useAddPriority } from "./use-add-priority.ts";
import { useAddText, type AddKind, type Saved } from "./use-add-text.ts";
import { useVoice, type VoiceState } from "./use-voice.ts";
import { VoiceButton } from "./voice-button.tsx";
import { PRIORITY_ICON } from "@/lib/notes/priority.ts";
import type { Priority } from "@shared/line/index.ts";
import { copy } from "@/content/index.ts";

export interface EditorSaved extends Saved {
  home: Suggestion | null;
  priority?: Priority;
}

const VOICE_HINT: Record<VoiceState, string | undefined> = {
  rest: undefined,
  starting: undefined,
  recording: copy.voice.listening,
  working: copy.voice.working,
};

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
  onToggleFull,
  onSubmit,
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
  onToggleFull: () => void;
  onSubmit: () => void;
}) {
  const words = useAddText(box, kind, initial, onSubmit);
  const { mentions, when } = words;
  const notes = useNotes();
  const [home, setHome] = useState<Suggestion | null>(null);
  const guesses = kind === "todo" && notes ? homeGuesses(notes, words.text) : [];
  const shown = home && !guesses.some((g) => g.key === home.key) ? [home, ...guesses] : guesses;
  const priority = useAddPriority(when.close);
  const speech = useVoice(voice, (said) => words.insert({ text: said }));
  useImperativeHandle(reader, () => () => ({
    ...words.saved(),
    home,
    ...(kind === "todo" && priority.value !== "normal" && { priority: priority.value }),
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
      end={
        kind === "journal" ? (
          <>
            <VoiceButton voice={speech} />
            <AddExpandButton full={full} onToggle={onToggleFull} />
          </>
        ) : (
          <AddToolbarButton
            icon={PRIORITY_ICON}
            label={copy.priority.title}
            pressed={priority.open || priority.value !== "normal"}
            onClick={priority.toggle}
          />
        )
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
        hint={VOICE_HINT[speech.state]}
        full={full}
        {...words.events}
        onInput={(e) => {
          priority.close();
          words.events.onInput(e);
        }}
      />
      {host && showBar && createPortal(bar, host)}
    </>
  );
}
