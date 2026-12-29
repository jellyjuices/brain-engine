import type { BuildKind } from "@/lib/notes/build-kinds.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { BuildKnow } from "./build-know.tsx";
import { BuildName } from "./build-name.tsx";
import { BuildNotes } from "./build-notes.tsx";
import type { SubjectBuildState } from "./use-subject-build.ts";

type BuildStepProps = {
  kind: BuildKind;
  notes: StoredNote[];
  build: SubjectBuildState;
};

export function BuildStep({ kind, notes, build }: BuildStepProps) {
  const { step, built, name, day, subjects, linked } = build;
  if (step === 0)
    return (
      <BuildName kind={kind} name={name} day={day} onName={build.setName} onDay={build.setDay} />
    );
  if (!built) return null;
  if (step === 1)
    return <BuildKnow notes={notes} built={built} picked={subjects} onChange={build.setSubjects} />;
  return <BuildNotes notes={notes} built={built} picked={linked} onChange={build.setLinked} />;
}
