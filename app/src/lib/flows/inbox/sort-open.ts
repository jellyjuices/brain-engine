import type { DoneToast } from "@/lib/flows/save/save-flow.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { makeTodo } from "@/lib/notes/todos.ts";
import { syncNow } from "@/lib/sync/sync.ts";
import { openTodo } from "@/lib/flows/todos/todo-flow.ts";
import { copy } from "@/content/index.ts";

type Subject = Pick<StoredNote, "path" | "title">;

const DATE = /^\d{4}-\d{2}-\d{2}$/;

async function openFiledTodo(into: Subject, text: string, when?: string): Promise<void> {
  await syncNow();
  await openTodo(
    makeTodo({
      text,
      path: into.path,
      subject: into.title,
      due: when && DATE.test(when) ? when : undefined,
    }),
  );
}

export function filedToast(into: Subject, text: string, when?: string): DoneToast {
  return {
    message: copy.sort.addedTo(into.title),
    href: noteHref(into.path),
    actions: [
      {
        label: copy.common.getDetails,
        onClick: () => void openFiledTodo(into, text, when),
      },
    ],
  };
}
