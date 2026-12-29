import { Stepper } from "@/components/stepper/stepper.tsx";
import { copy } from "@/content/index.ts";
import { useBrainName } from "@/hooks/use-brain-name.ts";
import type { SetupStart } from "@/lib/flows/setup/setup-intake-flow.ts";
import { AgentChapter } from "./agent/agent-chapter.tsx";
import { SetupEnd } from "./setup-end.tsx";
import { SetupIntake } from "./setup-intake.tsx";
import { SetupMoment } from "./setup-moment.tsx";
import { SetupPage } from "./setup-page.tsx";
import { railSteps } from "./setup-places.ts";
import { useFirstSetup } from "./use-first-setup.ts";
import { useStepFocus } from "./use-step-focus.ts";

const words = copy.setup;

export function SetupParts({ first }: { first: SetupStart }) {
  const setup = useFirstSetup(first);
  const { read, place, intake, start, open, leave, linkAgent, finish } = setup;
  const name = useBrainName();
  const area = useStepFocus(intake.track ?? place);
  const shown = intake.track ? { ...read, answers: 0 } : read;
  const rail = <Stepper direction="row" label={words.rail} steps={railSteps(place, shown)} />;

  function page() {
    switch (place) {
      case "welcome":
        return (
          <SetupPage look={{ moment: "movedIn" }} step={place} rail={rail}>
            <SetupMoment title={words.welcome} text={words.welcomeText(name)} onNext={start} />
          </SetupPage>
        );
      case "agent":
        return (
          <AgentChapter
            agent={read.agent}
            start="intro"
            rail={rail}
            nextLabel={words.next}
            onLinked={linkAgent}
            onClose={() => leave("agent")}
          />
        );
      case "intake":
        return (
          <SetupIntake
            name={name}
            agent={first.aiOff ? null : read.agent}
            answers={read.answers}
            intake={intake}
            rail={rail}
            onAnswered={setup.saveAnswers}
            onNext={() => leave("intake")}
          />
        );
      case "devices":
        return (
          <SetupPage look={{ moment: "linkDevices" }} step={place} rail={rail}>
            <SetupMoment
              title={words.devices}
              text={words.devicesText}
              later={words.devicesLater}
              onSkip={() => leave("devices")}
            />
          </SetupPage>
        );
      default:
        return <SetupEnd name={name} read={read} rail={rail} onPart={open} onOpen={finish} />;
    }
  }

  return <div ref={area}>{page()}</div>;
}
