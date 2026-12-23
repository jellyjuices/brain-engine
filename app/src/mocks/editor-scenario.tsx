import { useState, type ReactNode } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { ViewTabs } from "@/components/view-tabs/view-tabs.tsx";
import {
  EDITOR_WORDS,
  SAMPLES,
  type EditorField,
  type EditorKind,
  type EditorSample,
} from "./editor-data.ts";
import styles from "./editor-mock.module.css";

export function EditorScenario({
  title,
  start = "todo",
  children,
}: {
  title: string;
  start?: EditorKind;
  children: (sample: EditorSample) => ReactNode;
}) {
  const [kind, setKind] = useState<EditorKind>(start);
  return (
    <div className={styles.frame}>
      <p className={styles.label}>{title}</p>
      <ViewTabs
        views={EDITOR_WORDS.kinds}
        value={kind}
        onValueChange={(next) => setKind(next as EditorKind)}
        label={EDITOR_WORDS.scenario}
      />
      <div key={kind} className={styles.screen}>
        {children(SAMPLES[kind])}
      </div>
    </div>
  );
}

export function FieldPicker({
  field,
  value,
  onPick,
}: {
  field: EditorField;
  value: string;
  onPick: (value: string) => void;
}) {
  return (
    <List variant="ghost" label={EDITOR_WORDS.pick(field.label)}>
      {field.options.map((option) => (
        <ListRow
          key={option}
          title={option}
          end={option === value ? <Icon icon={CheckIcon} /> : undefined}
          onClick={() => onPick(option)}
        />
      ))}
    </List>
  );
}
