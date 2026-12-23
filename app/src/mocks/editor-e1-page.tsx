import { useState } from "react";
import { CheckSquareIcon } from "@phosphor-icons/react";
import { AddInput } from "@/components/add-input/add-input.tsx";
import { AddToolbar } from "@/components/add-panel/add-toolbar.tsx";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Markdown } from "@/components/markdown/markdown.tsx";
import { MentionDrawer } from "@/components/mention-suggestions/mention-drawer.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { Sheet } from "@/components/sheet/sheet.tsx";
import { ToolbarButton } from "@/components/toolbar/toolbar-button.tsx";
import { todoText } from "@/lib/notes/insert.ts";
import { copy } from "@/content/index.ts";
import { EDITOR_WORDS, type EditorField, type EditorSample } from "./editor-data.ts";
import { FieldPicker } from "./editor-scenario.tsx";
import { useMockBox, useMockSave } from "./use-mock-box.ts";
import styles from "./editor-mock.module.css";

export function EditorPageE1({ sample }: { sample: EditorSample }) {
  const [editing, setEditing] = useState(true);
  const [body, setBody] = useState(sample.body);
  const [title, setTitle] = useState(sample.title);
  const [values, setValues] = useState(() =>
    Object.fromEntries(sample.fields.map((f) => [f.id, f.value])),
  );

  if (!editing)
    return (
      <>
        <PageHeader
          kicker={sample.kindLabel}
          title={title}
          onBack={() => setEditing(true)}
          action={
            <Button size="sm" variant="outlined" onClick={() => setEditing(true)}>
              {copy.common.edit}
            </Button>
          }
        />
        <p className={styles.note}>{EDITOR_WORDS.saved(title)}</p>
        <Markdown src={body} path="mock/editor.md" />
      </>
    );

  return (
    <PageEditor
      sample={sample}
      title={title}
      body={body}
      values={values}
      onTitle={setTitle}
      onValue={(id, value) => setValues((v) => ({ ...v, [id]: value }))}
      onClose={(text) => {
        setBody(text);
        setEditing(false);
      }}
    />
  );
}

function PageEditor({
  sample,
  title,
  body,
  values,
  onTitle,
  onValue,
  onClose,
}: {
  sample: EditorSample;
  title: string;
  body: string;
  values: Record<string, string>;
  onTitle: (title: string) => void;
  onValue: (id: string, value: string) => void;
  onClose: (text: string) => void;
}) {
  const save = useMockSave();
  const { box, words, actions, pressed } = useMockBox(body, save.touch);
  const [picking, setPicking] = useState<EditorField | null>(null);
  function close() {
    onClose(words.read());
  }

  return (
    <>
      <PageHeader
        kicker={`${sample.kindLabel} · ${copy.notes.saveState[save.state]}`}
        title={title}
        onRename={(next) => {
          onTitle(next);
          save.touch();
        }}
        onBack={close}
        action={
          <Button size="sm" onClick={close}>
            {copy.common.done}
          </Button>
        }
      />
      <List label={EDITOR_WORDS.details}>
        {sample.fields.map((f) => (
          <ListRow
            key={f.id}
            icon={f.icon}
            title={values[f.id] ?? f.value}
            sub={f.label}
            chevron
            onClick={() => setPicking(f)}
          />
        ))}
      </List>
      {sample.targets && (
        <>
          <SectionHeader title={EDITOR_WORDS.targets} count={sample.targets.length} />
          <List label={EDITOR_WORDS.targets}>
            {sample.targets.map((t) => (
              <ListRow key={t.title} title={t.title} checked={t.done} />
            ))}
          </List>
        </>
      )}
      <AddInput
        ref={box}
        variant="secondary"
        words={{ label: copy.notes.editNote, hint: sample.hint }}
        {...words.events}
      />
      <AddToolbar
        variant="secondary"
        list={sample.kind !== "todo"}
        actions={actions}
        pressed={pressed}
        drawer={<MentionDrawer mentions={words.mentions} />}
        end={
          sample.kind !== "todo" && (
            <ToolbarButton
              icon={CheckSquareIcon}
              label={copy.notes.insertTodo}
              onClick={() => words.insert(todoText())}
            />
          )
        }
      />
      <Sheet
        open={picking !== null}
        onOpenChange={(open) => !open && setPicking(null)}
        title={picking ? EDITOR_WORDS.pick(picking.label) : ""}
        closeLabel={copy.common.close}
      >
        {picking && (
          <FieldPicker
            field={picking}
            value={values[picking.id] ?? picking.value}
            onPick={(value) => {
              onValue(picking.id, value);
              save.touch();
              setPicking(null);
            }}
          />
        )}
      </Sheet>
    </>
  );
}
