import { useState, type ReactNode } from "react";
import { useDarkPage } from "@/hooks/use-dark-page.ts";
import type { LinkedAgent } from "@/lib/sync/agent-api.ts";
import { IntakeAsk } from "./intake/intake-ask.tsx";
import { IntakeClaude } from "./intake/intake-claude.tsx";
import { IntakeDone } from "./intake/intake-done.tsx";
import { IntakeIntro } from "./intake/intake-intro.tsx";
import { SetupPage } from "./setup-page.tsx";
import type { SetupIntakeState } from "./use-setup-intake.ts";

export interface SetupIntakeProps {
  name: string;
  agent: LinkedAgent | null;
  answers: number;
  intake: SetupIntakeState;
  rail: ReactNode;
  onAnswered: (answers: number) => void;
  onNext: () => void;
}

function Night({ children }: { children: ReactNode }) {
  useDarkPage();
  return children;
}

export function SetupIntake(props: SetupIntakeProps) {
  const { name, agent, answers, intake, rail, onAnswered, onNext } = props;
  const [beat, setBeat] = useState<"intro" | "chat" | "done">("intro");
  const isDone = beat === "done";

  function finish() {
    intake.end();
    if (answers === 0) onNext();
    else setBeat("done");
  }

  function answered(count: number) {
    onAnswered(count);
    setBeat("done");
  }

  function step() {
    if (isDone) return <IntakeDone name={name} agent={agent} onNext={onNext} />;
    if (beat === "chat")
      return (
        <IntakeClaude
          before={answers}
          onBack={() => setBeat("intro")}
          onSkip={onNext}
          onAnswered={answered}
        />
      );
    return (
      <IntakeIntro
        name={name}
        isClaude={agent?.kind === "claude"}
        onChat={() => setBeat("chat")}
        onTrack={intake.begin}
        onSkip={onNext}
      />
    );
  }

  if (intake.track) return <IntakeAsk intake={intake} rail={rail} onFinish={finish} />;
  return (
    <SetupPage
      look={{ moment: isDone ? "answersSaved" : "interview" }}
      step={beat}
      rail={rail}
      working={beat === "chat"}
    >
      {isDone ? step() : <Night>{step()}</Night>}
    </SetupPage>
  );
}
