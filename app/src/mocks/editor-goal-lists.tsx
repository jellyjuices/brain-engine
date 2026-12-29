import { useEffect, useRef } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { targetSheet } from "@/components/target-sheet/target-sheet.tsx";
import { copy } from "@/content/index.ts";
import type { TargetDraft } from "@/lib/notes/target-draft.ts";
import { todoTitle } from "@/lib/notes/todo-title.ts";
import { EDITOR_WORDS, SAMPLES, type SheetDraft } from "./editor-data.ts";
import { editSample } from "./editor-edit-sheet.tsx";
import { todoSub } from "./editor-fields.ts";
import styles from "./editor-mock.module.css";

interface EditRow {
  title: string;
  sub?: string;
}

function EditRows({
  title,
  rows,
  onEdit,
}: {
  title: string;
  rows: EditRow[];
  onEdit: (place: number) => void;
}) {
  if (rows.length === 0) return null;
  return (
    <section className={styles.group}>
      <SectionHeader size="sm" title={title} count={rows.length} />
      <List label={title}>
        {rows.map((row, place) => (
          <ListRow
            key={`${place} ${row.title}`}
            size="sm"
            title={row.title}
            sub={row.sub}
            label={EDITOR_WORDS.edit(row.title)}
            onClick={() => onEdit(place)}
          />
        ))}
      </List>
    </section>
  );
}

export function EditorTodos({
  todos,
  onChange,
}: {
  todos: SheetDraft[];
  onChange: (todos: SheetDraft[]) => void;
}) {
  const latest = useRef({ todos, onChange });
  useEffect(() => {
    latest.current = { todos, onChange };
  });

  function keep(place: number, next: SheetDraft) {
    const now = latest.current;
    now.onChange(now.todos.map((todo, at) => (at === place ? next : todo)));
  }

  return (
    <EditRows
      title={copy.goals.todos}
      rows={todos.map(({ title, values }) => ({ title: todoTitle(title), sub: todoSub(values) }))}
      onEdit={(place) => void editSample(SAMPLES.todo, todos[place]!, (next) => keep(place, next))}
    />
  );
}

export function EditorTargets({
  targets,
  onChange,
}: {
  targets: TargetDraft[];
  onChange: (targets: TargetDraft[]) => void;
}) {
  async function edit(place: number) {
    const answer = await targetSheet(targets[place]!);
    if (answer?.kind === "delete") onChange(targets.filter((_, at) => at !== place));
    if (answer?.kind !== "save") return;
    const saved = { ...answer.draft, was: answer.draft.text };
    onChange(targets.map((target, at) => (at === place ? saved : target)));
  }

  return (
    <EditRows
      title={copy.goals.targets}
      rows={targets.map(({ text, rows }) => ({
        title: text,
        sub: rows.map((row) => row.text).join(" · "),
      }))}
      onEdit={(place) => void edit(place)}
    />
  );
}
