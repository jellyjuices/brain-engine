import { TodoRow } from "./todo-row.tsx";
import { deleteAction } from "./todo-row-actions.tsx";
import { niceDate } from "@/lib/notes/model.ts";

export interface FiledLineRowProps {
  path: string;
  date: string;
  text: string;
  onDelete: () => void;
  onOpen?: () => void;
}

export function FiledLineRow({ path, date, text, onDelete, onOpen }: FiledLineRowProps) {
  return (
    <TodoRow
      title={text}
      linksFrom={path}
      tag={niceDate(date)}
      actions={[deleteAction(onDelete)]}
      onOpen={onOpen}
      onMenu={onOpen}
    />
  );
}
