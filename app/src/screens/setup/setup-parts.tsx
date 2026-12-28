import { Stepper } from "@/components/stepper/stepper.tsx";
import { copy } from "@/content/index.ts";
import { useBrainName } from "@/hooks/use-brain-name.ts";
import type { SetupRead } from "@/lib/sync/setup-api.ts";
import { AgentChapter } from "./agent/agent-chapter.tsx";
import { SetupEnd } from "./setup-end.tsx";
import { SetupIntake } from "./setup-intake.tsx";
import { SetupMoment } from "./setup-moment.tsx";
import { SetupPage } from "./setup-page.tsx";
import { railSteps } from "./setup-places.ts";
import { useFirstSetup } from "./use-first-setup.ts";
import { useStepFocus } from "./use-step-focus.ts";

const words = copy.setup;

export function SetupParts({ first }: { first: SetupRead }) {
  const { read, place, start, open, leave, linkAgent, finish } = useFirstSetup(first);
  const name = useBrainName();
  const area = useStepFocus(place);
  const rail = <Stepper direction="row" label={words.rail} steps={railSteps(place, read)} />;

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
        return <SetupIntake name={name} rail={rail} onSkip={() => leave("intake")} />;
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
