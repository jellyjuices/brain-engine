import { TodoRow } from "./todo-row.tsx";
import { deleteAction } from "./todo-row-actions.tsx";
import { niceDate } from "@/lib/notes/model.ts";

export interface FiledLineRowProps {
  date: string;
  text: string;
  onDelete: () => void;
}

export function FiledLineRow({ date, text, onDelete }: FiledLineRowProps) {
  return <TodoRow title={text} tag={niceDate(date)} actions={[deleteAction(onDelete)]} />;
}
