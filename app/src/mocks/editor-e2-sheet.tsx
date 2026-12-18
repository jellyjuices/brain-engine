import { useState } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import { copy } from "@/content/index.ts";
import { EDITOR_WORDS, type EditorField, type EditorSample } from "./editor-data.ts";
import { FieldPicker } from "./editor-scenario.tsx";
import { useMockBox } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

type Step = "edit" | "leave" | EditorField;

export function EditorSheetE2({ sample }: { sample: EditorSample }) {
  const [open, setOpen] = useState(true);
  const [title, setTitle] = useState(sample.title);
  const [saved, setSaved] = useState(false);
  const look = kindLook(sample.shape);
  return (
    <>
      <p className={styles.note}>{EDITOR_WORDS.opensFrom}</p>
      <List label={sample.kindLabel}>
        <ListRow
          {...look}
          title={title}
          sub={sample.kindLabel}
          chevron
          onClick={() => setOpen(true)}
        />
      </List>
      {saved && <p className={styles.note}>{EDITOR_WORDS.saved(title)}</p>}
      {open && (
        <EditSheet
          sample={sample}
          title={title}
          onClose={(next) => {
            if (next !== null) {
              setTitle(next);
              setSaved(true);
            }
            setOpen(false);
          }}
        />
      )}
    </>
  );
}

function EditSheet({
  sample,
  title,
  onClose,
}: {
  sample: EditorSample;
  title: string;
  onClose: (title: string | null) => void;
}) {
  const [dirty, setDirty] = useState(false);
  const [step, setStep] = useState<Step>("edit");
  const [values, setValues] = useState(() =>
    Object.fromEntries(sample.fields.map((f) => [f.id, f.value])),
  );
  const { box, words, actions, pressed } = useMockBox(`${title}\n\n${sample.body}`, () =>
    setDirty(true),
  );
  function save() {
    onClose(words.read().split("\n")[0] ?? title);
  }

  return (
    <Sheet
      open
      onOpenChange={(next) => {
        if (next) return;
        if (dirty && step !== "leave") setStep("leave");
        else onClose(null);
      }}
      title={title}
      header={
        <SheetHead
          title={step === "leave" ? EDITOR_WORDS.leaveTitle(title) : title}
          context={
            <span className={styles.context}>
              <KindIcon name={sample.shape} icon={kindLook(sample.shape).icon} />
              {sample.kindLabel}
            </span>
          }
          onBack={typeof step === "object" ? () => setStep("edit") : undefined}
        />
      }
      closeLabel={copy.common.close}
    >
      <div hidden={step !== "edit"} className={styles.sheetBody}>
        <AddInput
          ref={box}
          variant="secondary"
          words={{ label: copy.notes.editNote, hint: sample.hint }}
          {...words.events}
        />
        <Chips>
          {sample.fields.map((f) => (
            <Chip
              key={f.id}
              variant="accent"
              icon={f.icon}
              label={values[f.id] ?? f.value}
              ariaLabel={`${f.label}: ${values[f.id] ?? f.value}`}
              onClick={() => setStep(f)}
            />
          ))}
        </Chips>
        <AddToolbar
          variant="secondary"
          list={sample.kind !== "todo"}
          actions={actions}
          pressed={pressed}
          drawer={<MentionDrawer mentions={words.mentions} />}
          end={null}
        />
        <SheetActions>
          <Button block onClick={save}>
            {EDITOR_WORDS.save}
          </Button>
        </SheetActions>
      </div>
      {typeof step === "object" && (
        <FieldPicker
          field={step}
          value={values[step.id] ?? step.value}
          onPick={(value) => {
            setValues((v) => ({ ...v, [step.id]: value }));
            setDirty(true);
            setStep("edit");
          }}
        />
      )}
      {step === "leave" && (
        <>
          <p className={styles.note}>{EDITOR_WORDS.leaveSub}</p>
          <SheetActions>
            <Button block variant="outlined" onClick={() => onClose(null)}>
              {EDITOR_WORDS.leave}
            </Button>
            <Button block onClick={() => setStep("edit")}>
              {EDITOR_WORDS.keepEditing}
            </Button>
          </SheetActions>
        </>
      )}
    </Sheet>
  );
}
