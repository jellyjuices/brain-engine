import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { copy } from "@/content/index.ts";
import { goalRequest } from "@/lib/notes/goal-draft.ts";
import { noteHref } from "@/lib/notes/model.ts";
import { go } from "@/lib/platform/router.ts";
import { queueGoal } from "@/lib/sync/goal-writes.ts";
import { noteAfterSync } from "./build-flow.ts";
import { saveFlow } from "./save-flow.ts";

export async function addGoal(): Promise<void> {
  const typed = await oneFieldSheet(copy.goals.addSheet);
  if (!typed) return;
  const request = goalRequest({ title: typed, why: "", targets: [], areas: [] });
  let sent = false;
  await saveFlow(
    () => queueGoal(request),
    async () => {
      sent = true;
      return null;
    },
  );
  if (!sent) return;
  const lower = request.title.toLowerCase();
  const made = await noteAfterSync((n) => n.type === "Goal" && n.title.toLowerCase() === lower);
  if (made) go(noteHref(made.path));
}
