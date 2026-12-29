import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { useNotes } from "@/hooks/use-notes.ts";
import type { BuildKind } from "@/lib/notes/build-kinds.ts";
import { BuildStep } from "./build-step.tsx";
import { BuildWaiting } from "./build-waiting.tsx";
import { stepProps } from "./step-props.ts";
import { COUNT, useSubjectBuild } from "./use-subject-build.ts";
import { copy } from "@/content/index.ts";

const TITLE = { person: copy.sort.person, place: copy.add.place, thing: copy.add.thing };

export function SubjectBuild({ kind }: { kind: BuildKind }) {
  const notes = useNotes();
  const build = useSubjectBuild(kind, notes ?? []);
  const { step, built } = build;
  if (!notes || (step > 0 && !built)) return <BuildWaiting title={TITLE[kind]} />;

  return (
    <WizardStep
      {...stepProps(kind, build)}
      title={TITLE[kind]}
      step={step}
      count={COUNT}
      stepLabel={copy.sort.stepOf(step + 1, COUNT)}
      backLabel={copy.common.back}
      nextBusy={build.busy}
      onClose={build.leave}
      onNext={build.next}
    >
      <BuildStep kind={kind} notes={notes} build={build} />
    </WizardStep>
  );
}
