import { AnswerEntry } from "@/components/answer-entry/answer-entry.tsx";
import { List } from "@/components/list/list.tsx";
import { dateWithYear } from "@/lib/notes/model.ts";
import type { Answer } from "@/lib/sync/answers-api.ts";

export function NoteAnswers({ path, answers }: { path: string; answers: Answer[] }) {
  return (
    <List>
      {answers.map(({ newest, older }) => (
        <AnswerEntry
          key={`${newest.date}:${newest.id}`}
          newest={newest}
          older={older}
          sub={dateWithYear(newest.date)}
          from={path}
        />
      ))}
    </List>
  );
}
