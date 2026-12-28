import { useEffect, useRef, useState } from "react";
import type { EditorSaved } from "./add-editor.tsx";
import { focusAtEnd } from "./focus-end.ts";
import { useHoldToPick } from "./use-hold-to-pick.ts";
import { onAddRequest, takeAddRequest, type AddRequest } from "./add-request.ts";
import { useAddPanelDraft } from "./use-add-panel-draft.ts";
import { isRecording, type VoiceState } from "./use-voice.ts";
import { useBackLayer } from "@/hooks/use-back-layer.ts";
import { useEscape } from "@/hooks/use-escape.ts";
import { useReturnFocus } from "@/hooks/use-return-focus.ts";
import { keepCaretInView } from "@/lib/platform/caret.ts";
import { pickSubject, saveJournal, saveNote } from "@/lib/flows/add/create-flow.ts";
import { addTodo } from "@/lib/flows/add/add-flow.ts";
import { todayIso, type StoredNote } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { getNote } from "@/lib/storage/store.ts";

export type Mode = "closed" | "open" | "todo" | "journal" | "note";

function useAddRequests(onRequest: (request: AddRequest) => void) {
  const latest = useRef(onRequest);
  useEffect(() => {
    latest.current = onRequest;
  });
  useEffect(() => {
    function open() {
      const request = takeAddRequest();
      if (request) latest.current(request);
    }
    open();
    return onAddRequest(open);
  }, []);
}

export function useAddPanel() {
  const [mode, setMode] = useState<Mode>("closed");
  const [busy, setBusy] = useState(false);
  const [closing, setClosing] = useState(false);
  const [full, setFull] = useState(false);
  const [target, setTarget] = useState<AddRequest | null>(null);
  const [about, setAbout] = useState<StoredNote | null>(null);
  const picking = useRef(false);
  const box = useRef<HTMLDivElement>(null);
  const reader = useRef<(() => EditorSaved) | null>(null);
  const [voiceStep, setVoiceStep] = useState<VoiceState>("rest");
  const finishVoice = useRef<() => void>(() => {});
  const { rememberOpener, returnFocus } = useReturnFocus();
  const editing = mode === "todo" || mode === "journal" || mode === "note";
  const releaseBack = useBackLayer(mode !== "closed" && !closing, () => close());
  const hold = useHoldToPick(
    mode === "closed" && !busy,
    () => setMode("open"),
    () => close(),
  );

  const draft = useAddPanelDraft(editing, mode, target?.into ?? about?.path, Boolean(target?.text));
  const { restored } = draft;

  useEffect(() => {
    if (editing) requestAnimationFrame(() => focusAtEnd(box.current));
  }, [editing, restored]);

  useAddRequests(async (request) => {
    const opener = document.activeElement;
    const subject = request.about ? await getNote(request.about) : undefined;
    if (request.about && !subject) return;
    rememberOpener(opener);
    setTarget(request);
    setAbout(subject ?? null);
    setClosing(false);
    if (request.kinds) setMode("open");
    else setMode(subject ? "note" : "todo");
  });

  useEscape(mode !== "closed", () => close());

  function writeNote(text: string, subject: StoredNote, date: string) {
    if (target?.save) return target.save(text);
    return saveNote(text, subject, date, target?.saved?.(subject.title));
  }

  function write(saved: EditorSaved) {
    const { text, date, recording } = saved;
    if (mode === "todo") return addTodo({ ...saved, into: target?.into, from: target?.from });
    const day = date ?? todayIso();
    if (mode === "note" && about) return writeNote(text, about, day);
    const linked = target?.into && { about: target.into };
    return saveJournal({ title: "", text, date: day, ...linked }, recording);
  }

  async function save() {
    const saved = reader.current?.();
    if (!saved?.text) return close();
    setBusy(true);
    try {
      if (await write(saved)) {
        draft.saved();
        close();
      }
    } finally {
      setBusy(false);
    }
  }

  function submit() {
    if (!busy) void save();
  }

  function close() {
    if (mode === "closed") return;
    releaseBack();
    box.current?.blur();
    setClosing(true);
  }

  function toggleFull() {
    setFull(!full);
    const area = box.current;
    area?.addEventListener("transitionend", () => keepCaretInView(area), { once: true });
  }

  function closed() {
    setClosing(false);
    setFull(false);
    setTarget(null);
    setAbout(null);
    draft.closed();
    setMode("closed");
    returnFocus();
  }

  async function note() {
    if (about) return setMode("note");
    if (picking.current) return;
    picking.current = true;
    try {
      const picked = await pickSubject();
      if (!picked) return;
      setAbout(picked);
      setMode((current) => (current === "open" ? "note" : current));
    } finally {
      picking.current = false;
    }
  }

  function main() {
    if (isRecording(voiceStep)) return finishVoice.current();
    if (busy || hold.takeClick()) return;
    if (editing) void save();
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
