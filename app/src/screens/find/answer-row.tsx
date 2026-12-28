import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { noteHref } from "@/lib/notes/model.ts";
import type { DeviceFind } from "@/lib/search/device-find.ts";

export interface AnswerRowProps {
  found: DeviceFind;
  onPick: () => void;
}

export function AnswerRow({ found, onPick }: AnswerRowProps) {
  const { answer, notes } = found;
  const note = answer && notes.find((x) => x.path === answer.path);
  if (!note) return null;
  return (
    <List>
      <ListRow
        href={noteHref(answer.path)}
        title={answer.text.replace(/\s+/g, " ").trim()}
        clamp
        sub={answer.date ? `${answer.date} · ${note.title}` : note.title}
        onClick={onPick}
      />
    </List>
  );
}
