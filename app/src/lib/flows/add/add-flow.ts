import type { Priority } from "@shared/line/index.ts";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import type { Suggestion } from "@/lib/notes/mention.ts";
import { longDate, noteHref, slugOf, todayIso } from "@/lib/notes/model.ts";
import { dayInText } from "@/lib/notes/when-word.ts";
import { go, navigate } from "@/lib/platform/router.ts";
import { getNote } from "@/lib/storage/store.ts";
import { filedPath } from "@/lib/sync/landing.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { queueInbox } from "@/lib/sync/writes.ts";
import { saveFlow, type DoneToast } from "@/lib/flows/save/save-flow.ts";
import { copy } from "@/content/index.ts";

export interface TodoAdd {
  text: string;
  tags: string[];
  into?: string;
  home: Suggestion | null;
  priority?: Priority;
  from?: string;
  toward?: string;
}

export async function addTodo(add: TodoAdd): Promise<boolean> {
  const into = add.into ?? (add.home?.kind === "subject" ? add.home.value : undefined);
  const tags =
    add.home?.kind === "tag" && !add.tags.includes(add.home.value)
      ? [...add.tags, add.home.value]
      : add.tags;
  const day = dayInText(add.text, todayIso());
  async function done(item: OutboxItem): Promise<DoneToast> {
    const filed = filedPath(item.id);
    const place = filed
      ? ((await getNote(filed).catch(() => undefined))?.title ?? slugOf(filed))
      : copy.nav.inbox;
    return {
      message: copy.sort.addedTo(place),
      ...(day && { detail: longDate(day) }),
      actions: [
        filed
          ? { label: copy.common.getDetails, onClick: () => go(noteHref(filed)) }
          : { label: copy.sort.openInbox, onClick: () => navigate("inbox") },
      ],
    };
  }
  const goal: [toward?: string] = add.toward ? [add.toward] : [];
  return saveFlow(() => queueInbox(add.text, into, tags, add.priority, add.from, ...goal), done);
}

export async function askForTodo(): Promise<void> {
  const text = await oneFieldSheet(copy.states.addTodoSheet);
  if (text) await addTodo({ text, tags: [], home: null });
}
