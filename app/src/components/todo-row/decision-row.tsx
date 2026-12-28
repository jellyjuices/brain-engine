import { TodoRow } from "./todo-row.tsx";
import { KindIcon } from "@/components/kind-icon/kind-icon.tsx";
import type { KindLook } from "@/lib/notes/kinds.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { plainText } from "@/lib/notes/search.ts";
import { whenLabel } from "@/lib/notes/when-label.ts";
import { go } from "@/lib/platform/router.ts";

export interface DecisionRowProps {
  text: string;
  path: string;
  due?: string;
  look?: KindLook;
  now: string;
  current?: boolean;
  href?: string;
  onOpen?: () => void;
}

export function DecisionRow(props: DecisionRowProps) {
  const { text, path, due, look, now, current, href, onOpen } = props;
  return (
    <TodoRow
      start={look && <KindIcon name={look.shape} icon={look.icon} />}
      title={plainText(text)}
      when={whenLabel({ due }, now)}
      current={current}
      href={href}
      onOpen={onOpen ?? (() => go(noteHref(path)))}
    />
  );
}
