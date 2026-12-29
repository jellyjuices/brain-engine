import { linkTo } from "@/lib/notes/link-choices.ts";
import { pickGoalDay, pickWhy } from "@/screens/goal/pick-goal-field.tsx";
import { pickLinked, pickPastDay } from "@/screens/note/pick-field.tsx";
import type { EditorSample, EditorValues, FieldId } from "./editor-data.ts";
import { sampleLinks } from "./editor-sheet-step.tsx";

function pickDay({ kind, title }: EditorSample, when?: string): Promise<string | null> {
  return kind === "goal" ? pickGoalDay(title, when) : pickPastDay(when);
}

export async function pickOnPage(
  id: FieldId,
  sample: EditorSample,
  values: EditorValues,
): Promise<EditorValues | null> {
  if (id === "why") {
    const why = await pickWhy(values.why);
    return why === null ? null : { why };
  }
  if (id === "link") {
    const note = await pickLinked(sampleLinks(sample.title));
    return note && { link: linkTo(note) };
  }
  const when = await pickDay(sample, values.when);
  return when === null ? null : { when };
}
