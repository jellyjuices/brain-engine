import { declineIdea, waitingIdeas } from "../../helper/ideas.ts";
import type { GoalIdeasResponse } from "../api-types-jobs.ts";
import { afterWrite, asUserError, type Ctx, text } from "../server-context.ts";

export function goalIdeasRoute(c: Ctx): GoalIdeasResponse {
  return { ideas: waitingIdeas(c.root) };
}

export function declineIdeaRoute(c: Ctx): { id: string } {
  const id = text(c.body.id, "id")!;
  afterWrite(c.root, () => asUserError(() => declineIdea(c.root, id)));
  return { id };
}
