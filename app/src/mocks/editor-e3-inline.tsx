import { useState } from "react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { Chip } from "@/components/chip/chip.tsx";
import { Chips } from "@/components/chip/chips.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { EDITOR_WORDS, type EditorField, type EditorSample } from "./editor-data.ts";
import { FieldPicker } from "./editor-scenario.tsx";
import { useMockBox, useMockSave } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

export function EditorInlineE3({ sample }: { sample: EditorSample }) {
  const [version, setVersion] = useState(0);
  return <InlinePage key={version} sample={sample} onUndo={() => setVersion((v) => v + 1)} />;
}

function InlinePage({ sample, onUndo }: { sample: EditorSample; onUndo: () => void }) {
  const save = useMockSave();
  const { box, words, actions, pressed } = useMockBox(sample.body, save.touch);
  const [focused, setFocused] = useState(false);
  const [picking, setPicking] = useState<EditorField | null>(null);
  const [values, setValues] = useState(() =>
    Object.fromEntries(sample.fields.map((f) => [f.id, f.value])),
  );
  const [targets, setTargets] = useState(sample.targets ?? []);
  const changed = save.state !== "open";

  return (
    <>
      <PageHeader
        kicker={changed ? copy.notes.saveState[save.state] : sample.kindLabel}
        title={sample.title}
        onRename={save.touch}
        onBack={() => {}}
        action={
          changed && (
            <Button size="sm" variant="outlined" onClick={onUndo}>
              {EDITOR_WORDS.undo}
            </Button>
          )
        }
      />
      <p className={styles.note}>{EDITOR_WORDS.tapToEdit}</p>
      <Chips>
        {sample.fields.map((f) => (
          <Chip
            key={f.id}
            variant={picking?.id === f.id ? "accent" : "tag"}
            icon={f.icon}
            label={values[f.id] ?? f.value}
            ariaLabel={`${f.label}: ${values[f.id] ?? f.value}`}
            onClick={() => setPicking(picking?.id === f.id ? null : f)}
          />
        ))}
      </Chips>
      {targets.length > 0 && (
        <>
          <SectionHeader title={EDITOR_WORDS.targets} count={targets.length} />
          <List label={EDITOR_WORDS.targets}>
            {targets.map((t, i) => (
              <ListRow
                key={t.title}
                title={t.title}
                checked={t.done}
                onClick={() => {
                  setTargets(targets.map((x, j) => (j === i ? { ...x, done: !x.done } : x)));
                  save.touch();
                }}
              />
            ))}
          </List>
        </>
      )}
      <div onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
        <AddInput
          ref={box}
          variant="secondary"
          words={{ label: copy.notes.editNote, hint: sample.hint }}
          {...words.events}
        />
      </div>
      {(focused || picking) && (
        <AddToolbar
          variant="secondary"
          list={sample.kind !== "todo"}
          actions={actions}
          pressed={pressed}
          drawer={
            picking ? (
              <FieldPicker
                field={picking}
                value={values[picking.id] ?? picking.value}
                onPick={(value) => {
                  setValues((v) => ({ ...v, [picking.id]: value }));
                  setPicking(null);
                  save.touch();
                }}
              />
            ) : (
              <MentionDrawer mentions={words.mentions} />
            )
          }
          end={null}
        />
      )}
    </>
  );
}
