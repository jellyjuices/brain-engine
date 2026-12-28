import type { GoalLists } from "@shared/todos/index.ts";
import { useKeptPath } from "@/hooks/use-kept-path.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useRoute } from "@/hooks/use-route.ts";
import { nextSteps } from "@/lib/notes/goal-next.ts";

export function useOpenGoal(lists: GoalLists | undefined) {
  const route = useRoute();
  const notes = useNotes();
  const rest = route.name === "goals" ? route.rest : "";
  const open = useKeptPath(lists?.goals, rest, "goals");
  const hasItem = open !== "" || nextSteps(lists?.goals ?? [], notes).length > 0;
  const areas = lists && [...lists.goals, ...lists.stopped].find((g) => g.path === open)?.areas;
  return { rest, open, hasItem, areas };
}
