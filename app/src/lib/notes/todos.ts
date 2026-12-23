import type { Priority } from "@shared/line/index.ts";
import { loopsIn, type ReadLoop } from "@shared/todos/index.ts";
import type { TodoRef } from "@/lib/sync/local-edit.ts";
import { isArchived, type StoredNote } from "./model.ts";

export function allLoops(notes: StoredNote[], opts: { done?: boolean } = {}): ReadLoop[] {
  return notes
    .filter((n) => !isArchived(n) && n.status !== "deprecated")
    .flatMap(loopsIn)
    .filter((l) => opts.done === undefined || l.done === opts.done);
}

export function todoRef(path: string, text: string) {
  return `${path}::${text}`;
}

export interface TodoSource {
  text: string;
  path: string;
  subject: string;
  kind?: TodoRef["kind"];
  ref?: string;
  due?: string | null;
  every?: string;
  priority?: Priority;
}

export function makeTodo({
  text,
  path,
  subject,
  kind,
  ref,
  due,
  every,
  priority,
}: TodoSource): TodoRef {
  return {
    text,
    path,
    subject,
    kind: kind ?? "todo",
    ref: ref ?? todoRef(path, text),
    ...(due && { due }),
    ...(every && { every }),
    ...(priority && { priority }),
  };
}
