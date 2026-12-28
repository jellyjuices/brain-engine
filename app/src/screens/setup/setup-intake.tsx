import type { ReactNode } from "react";
import { copy } from "@/content/index.ts";
import { useDarkPage } from "@/hooks/use-dark-page.ts";
import { SetupMoment } from "./setup-moment.tsx";
import { SetupPage } from "./setup-page.tsx";

const words = copy.setup;

export interface SetupIntakeProps {
  name: string;
  rail: ReactNode;
  onSkip: () => void;
}

export function SetupIntake({ name, rail, onSkip }: SetupIntakeProps) {
  useDarkPage();
  return (
    <SetupPage look={{ moment: "interview" }} step="intake" rail={rail}>
      <SetupMoment
        title={words.intake}
        text={words.intakeText(name)}
        later={words.intakeLater}
        onSkip={onSkip}
      />
    </SetupPage>
  );
}
