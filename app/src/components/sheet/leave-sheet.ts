import { copy } from "@/content/index.ts";
import { confirmSheet } from "./confirm-sheet.tsx";

export async function leaveUnsaved(what: string): Promise<boolean> {
  const words = copy.goals.fields;
  const answer = await confirmSheet(words.leaveTitle, words.leaveBody(what), [
    { id: "keep", label: words.keepEditing },
    { id: "leave", label: words.leave, variant: "outlined" },
  ]);
  return answer === "leave";
}
