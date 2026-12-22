import { newId } from "./goals-dates.ts";
import type { Line, LineItem } from "./goals-types.ts";

export interface LineDraft {
  name: string;
  rows: LineItem[];
}

export function blankRow(): LineItem {
  return { id: newId(), text: "" };
}

export function lineText({ name, rows }: Line) {
  return rows[0] ? `${name} · ${rows[0].text}` : name;
}

export function lineFrom({ name, rows }: LineDraft, id = newId()): Line {
  return {
    id,
    name: name.trim(),
    rows: rows
      .map((row) => ({ ...row, text: row.text.trim() }))
      .filter((row) => row.text.length > 0),
  };
}
