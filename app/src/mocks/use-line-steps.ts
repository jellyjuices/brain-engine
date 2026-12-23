import { toast } from "@/components/toast/toast-store.ts";
import { useGoalsMock } from "./goals-context.ts";
import { TODAY } from "./goals-dates.ts";
import type { Goal, HistoryEntry, Line, LineItem } from "./goals-types.ts";
import { GOALS_WORDS as W } from "./goals-words.ts";

function putBack<T>(all: T[], item: T, from: T[]) {
  const place = from.indexOf(item);
  return [...all.slice(0, place), item, ...all.slice(place)];
}

export function useLineSteps(goal: Goal, line: Line) {
  const { change, saveLine } = useGoalsMock();

  function keep(text: string, after: Line | undefined, undoLines: (lines: Line[]) => Line[]) {
    const entry: HistoryEntry = { date: TODAY, text };
    saveLine(goal.id, line.id, after, entry);
    toast(W.done, {
      detail: text,
      areas: goal.areas.length ? goal.areas : ["general"],
      action: {
        label: W.undo,
        onClick: () =>
          change(goal.id, (old) => ({
            ...old,
            lines: undoLines(old.lines),
            history: old.history.filter((item) => item !== entry),
          })),
      },
    });
  }

  return {
    finish: () => keep(line.name, undefined, (lines) => putBack(lines, line, goal.lines)),
    finishRow: (row: LineItem) =>
      keep(
        `${line.name}: ${row.text}`,
        { ...line, rows: line.rows.filter((old) => old.id !== row.id) },
        (lines) =>
          lines.map((old) =>
            old.id === line.id ? { ...old, rows: putBack(old.rows, row, line.rows) } : old,
          ),
      ),
  };
}
