import { copy } from "@/content/index.ts";
import type { BuildKind } from "@/lib/notes/build-kinds.ts";
import type { SubjectBuildState } from "./use-subject-build.ts";

export function stepProps(kind: BuildKind, build: SubjectBuildState) {
  const { step, name, title, chosen, linked } = build;
  if (step === 0)
    return {
      question: copy.sort.nameQuestion[kind],
      hint: copy.sort.nameHint,
      nextDisabled: !name.trim(),
      nextLabel: copy.sort.addKind[kind],
    };
  const skip = { skipLabel: copy.sort.skip, onSkip: build.forward };
  if (step === 1)
    return {
      ...skip,
      question: kind === "person" ? copy.sort.howKnow(title) : copy.sort.belongsWith(title),
      hint: copy.sort.pickAny,
      nextDisabled: chosen.length === 0,
      nextLabel: copy.sort.addKnown(
        title,
        chosen.map((n) => n.title),
      ),
    };
  return {
    ...skip,
    question: copy.sort.addNotesTo(title),
    hint: copy.sort.alreadyName(title),
    nextDisabled: linked.size === 0,
    nextLabel: copy.sort.addCount(linked.size, title),
  };
}
