import { useRef, useState } from "react";
import { isEditing, type Mode } from "./add-mode.ts";
import { useAddArea } from "./use-add-area.ts";
import { useAddNote } from "./use-add-note.ts";
import { useAddPanelDraft } from "./use-add-panel-draft.ts";
import { useAddSave } from "./use-add-save.ts";
import { useAddTarget } from "./use-add-target.ts";
import { useHoldToPick } from "./use-hold-to-pick.ts";
import { isRecording, type VoiceState } from "./use-voice.ts";
import { useBackLayer } from "@/hooks/use-back-layer.ts";
import { useEscape } from "@/hooks/use-escape.ts";
import { go } from "@/lib/platform/router.ts";

export function useAddPanel() {
  const [mode, setMode] = useState<Mode>("closed");
  const [closing, setClosing] = useState(false);
  const [voiceStep, setVoiceStep] = useState<VoiceState>("rest");
  const finishVoice = useRef<() => void>(() => {});
  const editing = isEditing(mode);
  const { target, about, setAbout, clear, returnFocus } = useAddTarget((next) => {
    setClosing(false);
    setMode(next);
  });
  const note = useAddNote(about, setAbout, setMode);
  const draft = useAddPanelDraft(editing, mode, target?.into ?? about?.path, Boolean(target?.text));
  const { restored } = draft;
  const { box, full, setFull, toggleFull } = useAddArea(editing, restored);
  const { busy, reader, submit } = useAddSave({ mode, target, about }, saved, close);
  const releaseBack = useBackLayer(mode !== "closed" && !closing, close);
  const hold = useHoldToPick(mode === "closed" && !busy, () => setMode("open"), close);
  useEscape(mode !== "closed", close);

  function saved() {
    draft.saved();
    close();
  }

  function close() {
    if (mode === "closed") return;
    releaseBack();
    box.current?.blur();
    setClosing(true);
  }

  function closed() {
    setClosing(false);
    setFull(false);
    clear();
    draft.closed();
    setMode("closed");
    returnFocus();
  }

  function main() {
    if (isRecording(voiceStep)) return finishVoice.current();
    if (busy || hold.takeClick()) return;
    if (editing) submit();
    else if (mode === "open") close();
    else setMode("open");
  }

  function other() {
    close();
    go("/add");
  }

  return {
    mode,
    setMode,
    busy,
    closing,
    full,
    target,
    about,
    box,
    reader,
    restored,
    keepDraft: draft.keep,
    editing,
    hold,
    close,
    closed,
    toggleFull,
    submit,
    note,
    main,
    other,
    voiceStep,
    setVoiceStep,
    finishVoice,
  };
}
