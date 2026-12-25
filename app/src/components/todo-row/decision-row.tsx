import { TodoRow } from "./todo-row.tsx";
import { noteHref } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { whenLabel } from "@/lib/notes/when-label.ts";
import { go } from "@/lib/platform/router.ts";

export interface DecisionRowProps {
  text: string;
  path: string;
  due?: string;
  now: string;
  current?: boolean;
  onOpen?: () => void;
}

export function DecisionRow({ text, path, due, now, current, onOpen }: DecisionRowProps) {
  return (
    <TodoRow
      title={plainText(text)}
      when={whenLabel({ due }, now)}
      current={current}
      onOpen={onOpen ?? (() => go(noteHref(path)))}
    />
  );
}
