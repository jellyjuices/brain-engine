import { useImperativeHandle, useRef, useState, type Ref } from "react";
import { flushSync } from "react-dom";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { focusAtEnd } from "@/components/add-panel/focus-end.ts";
import { useCaretAboveBar } from "@/components/live-input/use-caret-above-bar.ts";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { PropertyList } from "@/components/property-list/property-list.tsx";
import type { AwayBy } from "@/components/sheet/sheet.tsx";
import { copy } from "@/content/index.ts";
import { dateText, type Insertion } from "@/lib/notes/insert.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import {
  EDITOR_WORDS,
  type EditorSample,
  type EditorValues,
  type FieldId,
  type SheetDraft,
} from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { DayStep } from "./editor-pickers.tsx";
import { SheetFieldStep } from "./editor-sheet-step.tsx";
import { useMockBox } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

type Step =
  { id: "edit" } | { id: "day"; answer: (day: Insertion | null) => void } | { id: FieldId };

const EDIT: Step = { id: "edit" };

export interface SheetFormHandle {
  leave: (by: AwayBy) => void;
}

export function SheetForm({
  ref,
  sample,
  start,
  onChange,
  onSave,
}: {
  ref: Ref<SheetFormHandle>;
  sample: EditorSample;
  start: SheetDraft;
  onChange: (draft: SheetDraft) => void;
  onSave: (draft: SheetDraft) => void;
}) {
  const [draft, setDraft] = useState(start);
  const [step, setStep] = useState<Step>(EDIT);
  const [inTitle, setInTitle] = useState(false);
  const [needsName, setNeedsName] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  useCaretAboveBar(bar);
  const title = useMockBox({
    initial: start.title,
    blocks: "none",
    onText: (words) => change({ title: words.replace(/\s*\n\s*/g, " ") }),
    askDate,
  });
  const text = useMockBox({
    initial: start.text,
    onText: (words) => change({ text: words }),
    askDate,
  });
  const active = inTitle ? title : text;
  const { mentions } = active.words;
  const name = todoTitle(draft.title);

  useImperativeHandle(ref, () => ({
    leave(by) {
      const isPicking = step.id === "edit" && mentions.suggestions.length > 0;
      if (by === "escape" && isPicking) mentions.dismiss();
      else save();
    },
  }));

  function save() {
    if (name) return onSave(draft);
    flushSync(() => {
      setStep(EDIT);
      setNeedsName(true);
    });
    focusAtEnd(title.box.current);
  }

  function change(next: Partial<SheetDraft>) {
    const now = { ...draft, ...next };
    setDraft(now);
    onChange(now);
  }

  function askDate() {
    return new Promise<Insertion | null>((answer) => setStep({ id: "day", answer }));
  }

  function showEdit() {
    setStep(EDIT);
  }

  function pickField(picked: EditorValues) {
    change({ values: { ...draft.values, ...picked } });
    showEdit();
  }

  function leaveDay(day: Insertion | null) {
    showEdit();
    if ("answer" in step) step.answer(day);
  }

  return (
    <>
      <div hidden={step.id !== "edit"} className={styles.sheetForm}>
        <div className={styles.title} onFocus={() => setInTitle(true)}>
          <AddInput
            ref={title.box}
            variant="secondary"
            size="lg"
            words={{ label: copy.notes.editTitle, hint: copy.add.name }}
            onEnter={() => focusAtEnd(text.box.current)}
            {...title.words.events}
          />
          {needsName && !name && (
            <p role="alert" className={styles.needsName}>
              {EDITOR_WORDS.needsName}
            </p>
          )}
        </div>
        <div className={styles.text} onFocus={() => setInTitle(false)}>
          <AddInput
            ref={text.box}
            variant="secondary"
            words={{ label: copy.notes.editNote, hint: sample.hint }}
            {...text.words.events}
          />
        </div>
        <PropertyList
          properties={sample.fields.map((id) => fieldView(id, draft.values))}
          onOpen={(id) => setStep({ id })}
        />
        <div ref={bar} className={styles.bar}>
          <AddToolbar
            variant="secondary"
            list={sample.kind !== "todo"}
            actions={{ ...active.actions, list: text.actions.list }}
            pressed={active.pressed}
            drawer={<MentionDrawer mentions={mentions} />}
            save={{ onSave: save, disabled: !name }}
          />
        </div>
      </div>
      {step.id === "day" && (
        <DayStep
          title={copy.notes.insertDate}
          onPick={(day) => leaveDay(dateText(day))}
          onBack={() => leaveDay(null)}
        />
      )}
      {step.id !== "day" && step.id !== "edit" && (
        <SheetFieldStep
          id={step.id}
          title={name}
          values={draft.values}
          onPick={pickField}
          onBack={showEdit}
        />
      )}
    </>
  );
}
