import { useGoalsMock } from "./goals-context.ts";
import { TODAY } from "./goals-dates.ts";
import type { Goal, Line, LineItem } from "./goals-types.ts";

export function useLineSteps(goal: Goal, line: Line) {
  const { saveLine, ask } = useGoalsMock();

  function keep(text: string, after?: Line) {
    saveLine(goal.id, line.id, after, { date: TODAY, text });
    ask({ kind: "kept", goalId: goal.id, text, before: goal });
  }

  return {
    finish: () => keep(line.name),
    finishRow: (row: LineItem) =>
      keep(`${line.name}: ${row.text}`, {
        ...line,
        rows: line.rows.filter((old) => old.id !== row.id),
      }),
  };
}
