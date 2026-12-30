import styles from "./note.module.css";
import { ChatCircleDotsIcon, PlusIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { requestAdd } from "@/components/add-panel/add-request.ts";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { TodoRefRow } from "@/components/todo-row/todo-ref-row.tsx";
import { useGroups } from "@/hooks/use-groups.ts";
import { useNoteJobs } from "@/hooks/use-note-jobs.ts";
import { usePoll } from "@/hooks/use-poll.ts";
import { askRow, type AskRow } from "@/lib/notes/ask-state.ts";
import { typeLook } from "@/lib/notes/kinds.ts";
import {
  fileAsks,
  fileNotes,
  fileTodos,
  intakeQuestions,
  type FileAsk,
} from "@/lib/notes/file-results.ts";
import { READ_POLL_MS } from "@/lib/notes/found-rows.ts";
import { shownName } from "@/lib/notes/locks.ts";
import { noteHref, type StoredNote } from "@/lib/notes/model.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { go } from "@/lib/platform/router.ts";
import { loadGroups } from "@/lib/sync/groups.ts";
import { loadNoteJobs } from "@/lib/sync/note-jobs.ts";
import { FileAskRow } from "./file-ask-row.tsx";
import { FileSection } from "./file-section.tsx";
import { copy } from "@/content/index.ts";

const READING: Record<FileAsk, string> = {
  split: copy.found.reading,
  enrich: copy.found.reading,
  intake: copy.sort.writingQuestions,
};

function pendingRow(row: AskRow | undefined) {
  if (!row || row.state === "done") return undefined;
  return <FileAskRow row={row} reading={READING[row.ask]} />;
}

export function FileResults({ note, notes }: { note: StoredNote; notes: StoredNote[] }) {
  const groups = useGroups();
  const asks = fileAsks(note);
  const asksIntake = asks.includes("intake");
  const noteJobs = useNoteJobs(note.path, asksIntake);
  const rows = new Map(asks.map((a) => [a, askRow(groups, note.path, a, noteJobs)]));
  usePoll(
    () => Promise.all([loadGroups(), asksIntake && loadNoteJobs(note.path)]),
    READ_POLL_MS,
    [...rows.values()].some((r) => r.state === "reading"),
  );
  const todos = fileTodos(notes, note);
  const added = fileNotes(notes, note);
  const questions = intakeQuestions(note);
  const none = <p className={styles.pending}>{copy.sort.noneFound}</p>;
  return (
    <>
      {(rows.has("split") || todos.length > 0) && (
        <FileSection
          title={copy.sort.todosFound}
          count={todos.length}
          pending={pendingRow(rows.get("split"))}
        >
          {todos.length === 0 ? (
            none
          ) : (
            <List variant="plain">
              {todos.map((t) => (
                <TodoRefRow
                  key={`${t.note.path}::${t.text}`}
                  todo={makeTodo({
                    text: t.text,
                    due: t.due,
                    every: t.every,
                    priority: t.priority,
                    path: t.note.path,
                    subject: shownName(t.note).title,
                  })}
                />
              ))}
            </List>
          )}
        </FileSection>
      )}
      {(rows.has("enrich") || added.length > 0) && (
        <FileSection
          title={copy.sort.notesAdded}
          count={added.length}
          pending={pendingRow(rows.get("enrich"))}
        >
          {added.length === 0 ? (
            none
          ) : (
            <List>
              {added.map(({ note: n, lines }) => (
                <ListRow
                  key={n.path}
                  {...typeLook(n.type)}
                  {...shownName(n)}
                  sub={copy.sort.newNotes(lines)}
                  href={noteHref(n.path)}
                  chevron
                />
              ))}
            </List>
          )}
        </FileSection>
      )}
      {(rows.has("intake") || questions.length > 0) && (
        <FileSection title={copy.sort.intake} pending={pendingRow(rows.get("intake"))}>
          <List>
            <ListRow
              icon={ChatCircleDotsIcon}
              title={copy.sort.questionsReady(questions.length)}
              sub={copy.sort.oneAtATime}
            />
          </List>
          <div className={styles.addHere}>
            <Button block disabled={questions.length === 0} onClick={() => go("/intake")}>
              {copy.sort.startIntake}
            </Button>
          </div>
        </FileSection>
      )}
      <div className={styles.addHere}>
        <Button
          variant="outlined"
          icon={PlusIcon}
          block
          onClick={() => requestAdd({ from: note.path })}
        >
          {copy.sort.addFrom(note.title)}
        </Button>
      </div>
    </>
  );
}
