import { useCallback, useState } from "react";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { GoOnlineAddress, isAddressReady } from "./go-online-address.tsx";
import { FAIL_AT, ONLINE_WORDS, PREPARE, PUBLISH, type OnlineScene } from "./go-online-data.ts";
import { GoOnlineDoor } from "./go-online-door.tsx";
import { GoOnlineLinkStep } from "./go-online-link-step.tsx";
import { FIRST_ANSWERS, type OnlinePlace } from "./go-online-place.ts";
import { GoOnlineRunStep } from "./go-online-run-step.tsx";
import { useMockRun } from "./go-online-run.ts";
import { GoOnlineSignInStep } from "./go-online-sign-in-step.tsx";
import { useMockSignIn, type SignInOutcome } from "./go-online-sign-in.ts";
import { BRAIN, workersHost } from "./pairing-data.ts";

export interface GoOnlineWizardProps {
  scene: OnlineScene;
  nested?: boolean;
  door?: boolean;
  from?: OnlinePlace;
  onBack?: () => void;
  onLeave: (started: boolean, place: OnlinePlace) => void;
  onFinish: (host: string, device: string | null) => void;
}

function firstTry(scene: OnlineScene): SignInOutcome {
  if (scene === "offline") return "offline";
  return scene === "signIn" ? "failed" : "ok";
}

export function GoOnlineWizard(props: GoOnlineWizardProps) {
  const { scene, nested, door = true, from, onBack, onLeave, onFinish } = props;
  const [step, setStep] = useState(from?.step ?? 0);
  const [answers, setAnswers] = useState(from?.answers ?? FIRST_ANSWERS);
  const [device, setDevice] = useState<string | null>(null);
  const prepare = useMockRun(PREPARE.length, FAIL_AT[scene]?.prepare);
  const publish = useMockRun(PUBLISH.length, FAIL_AT[scene]?.publish);
  const startPrepare = prepare.start;
  const signedIn = useCallback(() => {
    setStep(1);
    startPrepare();
  }, [startPrepare]);
  const signIn = useMockSignIn(firstTry(scene), signedIn);

  const count = door ? 6 : 5;
  const free = workersHost(answers.account);
  const host = answers.domain ?? free;

  function leave() {
    onLeave(step > 0, { step, answers });
  }

  const shared = {
    title: ONLINE_WORDS.title,
    step,
    count,
    stepLabel: ONLINE_WORDS.stepOf(step + 1, count),
    backLabel: copy.common.back,
    nested,
    onClose: step === 0 && onBack ? onBack : leave,
    onLeave: leave,
  };

  function next() {
    setStep(step + 1);
  }

  const linked = useCallback(
    (name: string | null) => {
      if (!door) return onFinish(host, name);
      setDevice(name);
      setStep(5);
    },
    [door, host, onFinish],
  );

  switch (step) {
    case 0:
      return <GoOnlineSignInStep shared={shared} signIn={signIn} />;
    case 1:
      return (
        <GoOnlineRunStep
          shared={shared}
          words={ONLINE_WORDS.prepare}
          items={PREPARE}
          run={prepare}
          onDone={next}
        />
      );
    case 2:
      return (
        <WizardStep
          {...shared}
          question={ONLINE_WORDS.address.question}
          hint={ONLINE_WORDS.address.hint}
          nextLabel={ONLINE_WORDS.next}
          nextDisabled={!isAddressReady(answers)}
          onNext={next}
        >
          <GoOnlineAddress
            answers={answers}
            onChange={(change) => setAnswers({ ...answers, ...change })}
          />
        </WizardStep>
      );
    case 3:
      return (
        <GoOnlineRunStep
          shared={shared}
          words={{
            ...ONLINE_WORDS.publish,
            hint: ONLINE_WORDS.publish.hint(host),
            doneHint: ONLINE_WORDS.publish.doneHint(host),
          }}
          items={PUBLISH}
          run={publish}
          onBack={() => setStep(2)}
          onDone={next}
        />
      );
    case 4:
      return <GoOnlineLinkStep shared={shared} host={host} onDone={linked} />;
    default:
      return (
        <WizardStep
          {...shared}
          question={ONLINE_WORDS.door.question(BRAIN.name)}
          hint={ONLINE_WORDS.door.hint}
          nextLabel={ONLINE_WORDS.door.finish}
          onNext={() => onFinish(host, device)}
        >
          <GoOnlineDoor
            freeHost={free}
            ownDomain={answers.domain !== null}
            claudeHasToken={scene === "claude"}
          />
        </WizardStep>
      );
  }
}
