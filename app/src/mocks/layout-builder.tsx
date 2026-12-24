import { useState } from "react";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { BuildKnow } from "@/screens/build/build-know.tsx";
import { BuildNotes } from "@/screens/build/build-notes.tsx";
import screen from "@/shell/screen-host.module.css";
import clsx from "clsx";
import { copy } from "@/content/index.ts";
import { BUILT, NOTES } from "./layout-data.ts";

export function LayoutBuilder({ onNext }: { onNext?: () => void }) {
  const [step, setStep] = useState(1);
  const [subjects, setSubjects] = useState(new Set<string>());
  const [linked, setLinked] = useState(new Set<string>());
  const title = BUILT.title;
  const chosen = NOTES.filter((n) => subjects.has(n.path));
  const know = step === 1;

  function flip() {
    setStep(know ? 2 : 1);
  }

  return (
    <div className={screen.screenHost}>
      <main className={clsx(screen.screen, screen.flush)}>
        <WizardStep
          title={copy.sort.person}
          step={step}
          count={3}
          stepLabel={copy.sort.stepOf(step + 1, 3)}
          backLabel={copy.common.back}
          question={know ? copy.sort.howKnow(title) : copy.sort.addNotesTo(title)}
          hint={know ? copy.sort.pickAny : copy.sort.alreadyName(title)}
          nextLabel={
            know
              ? copy.sort.addKnown(
                  title,
                  chosen.map((n) => n.title),
                )
              : copy.sort.addCount(linked.size, title)
          }
          nextDisabled={know ? chosen.length === 0 : linked.size === 0}
          onClose={() => setStep(1)}
          skipLabel={copy.sort.skip}
          onSkip={flip}
          onNext={() => {
            onNext?.();
            flip();
          }}
        >
          {know ? (
            <BuildKnow notes={NOTES} built={BUILT} picked={subjects} onChange={setSubjects} />
          ) : (
            <BuildNotes notes={NOTES} built={BUILT} picked={linked} onChange={setLinked} />
          )}
        </WizardStep>
      </main>
    </div>
  );
}
