import { useState } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { dateText, type Insertion } from "@/lib/notes/insert.ts";
import { kindLook } from "@/lib/notes/kinds.ts";
import type { EditorSample, EditorValues, FieldId } from "./editor-data.ts";
import { fieldView } from "./editor-fields.ts";
import { DayStep } from "./editor-pickers.tsx";
import { SheetFieldStep } from "./editor-sheet-step.tsx";
import { useMockBox } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

export interface SheetDraft {
  text: string;
  values: EditorValues;
}

type Step =
  { id: "edit" } | { id: "day"; answer: (day: Insertion | null) => void } | { id: FieldId };

const EDIT: Step = { id: "edit" };

export function SheetForm({
  sample,
  title,
  draft,
  onChange,
  onSave,
}: {
  sample: EditorSample;
  title: string;
  draft: SheetDraft;
  onChange: (change: Partial<SheetDraft>) => void;
  onSave: () => void;
}) {
  const [step, setStep] = useState<Step>(EDIT);
  const look = kindLook(sample.shape);
  const { box, words, actions, pressed } = useMockBox({
    initial: draft.text,
    tags: draft.values.tags,
    onTags: (tags) => onChange({ values: { ...draft.values, tags } }),
    onText: (text) => onChange({ text }),
    askDate: () => new Promise((answer) => setStep({ id: "day", answer })),
  });

  function showEdit() {
    setStep(EDIT);
  }

  function pickField(change: EditorValues) {
    onChange({ values: { ...draft.values, ...change } });
    showEdit();
  }

  function leaveDay(day: Insertion | null) {
    showEdit();
    if ("answer" in step) step.answer(day);
  }

  return (
    <>
      <div hidden={step.id !== "edit"} className={styles.sheetBody}>
        <SheetHead
          title={title}
          context={
            <span className={styles.context}>
              <KindIcon name={look.shape} icon={look.icon} />
              {sample.kindLabel}
            </span>
          }
        />
        <AddInput
          ref={box}
          variant="secondary"
          words={{ label: copy.notes.editNote, hint: sample.hint }}
          {...words.events}
        />
        <Chips>
          {sample.fields
            .map((id) => fieldView(id, draft.values))
            .map(({ id, label, value, icon }) => (
              <Chip
                key={id}
                variant="accent"
                icon={icon}
                label={value}
                ariaLabel={`${label}: ${value}`}
                onClick={() => setStep({ id })}
              />
            ))}
        </Chips>
        <AddToolbar
          variant="secondary"
          list={sample.kind !== "todo"}
          actions={actions}
          pressed={pressed}
          drawer={<MentionDrawer mentions={words.mentions} />}
        />
        <SheetActions>
          <Button block onClick={onSave}>
            {copy.common.save}
          </Button>
        </SheetActions>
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
          title={title}
          values={draft.values}
          onPick={pickField}
          onBack={showEdit}
        />
      )}
    </>
  );
}
