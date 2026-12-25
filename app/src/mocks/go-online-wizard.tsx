import { useCallback, useState } from "react";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { copy } from "@/content/index.ts";
import { GoOnlineAddress, isAddressReady, type AddressAnswers } from "./go-online-address.tsx";
import { FAIL_AT, ONLINE_WORDS, PREPARE, PUBLISH, type OnlineScene } from "./go-online-data.ts";
import { GoOnlineDoor } from "./go-online-door.tsx";
import { GoOnlineRunStep } from "./go-online-run-step.tsx";
import { useMockRun } from "./go-online-run.ts";
import { GoOnlineSignInStep } from "./go-online-sign-in-step.tsx";
import { useMockSignIn, type SignInOutcome } from "./go-online-sign-in.ts";
import { BRAIN, workersHost } from "./pairing-data.ts";
import { PairingCode } from "./pairing-code.tsx";

const COUNT = 6;

export interface GoOnlineWizardProps {
  scene: OnlineScene;
  onLeave: (started: boolean) => void;
  onFinish: (host: string) => void;
}

function firstTry(scene: OnlineScene): SignInOutcome {
  if (scene === "offline") return "offline";
  return scene === "signIn" ? "failed" : "ok";
}

export function GoOnlineWizard({ scene, onLeave, onFinish }: GoOnlineWizardProps) {
  const [step, setStep] = useState(0);
  const [answers, setAnswers] = useState<AddressAnswers>({
    account: BRAIN.account,
    domain: null,
    password: "",
    again: "",
  });
  const prepare = useMockRun(PREPARE.length, FAIL_AT[scene]?.prepare);
  const publish = useMockRun(PUBLISH.length, FAIL_AT[scene]?.publish);
  const startPrepare = prepare.start;
  const signedIn = useCallback(() => {
    setStep(1);
    startPrepare();
  }, [startPrepare]);
  const signIn = useMockSignIn(firstTry(scene), signedIn);

  const free = workersHost(answers.account);
  const host = answers.domain ?? free;
  const shared = {
    title: ONLINE_WORDS.title,
    step,
    count: COUNT,
    stepLabel: ONLINE_WORDS.stepOf(step + 1, COUNT),
    backLabel: copy.common.back,
    onClose: () => onLeave(step > 0),
  };

  function next() {
    setStep(step + 1);
  }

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
      return (
        <WizardStep
          {...shared}
          question={ONLINE_WORDS.link.question}
          nextLabel={ONLINE_WORDS.next}
          onNext={next}
        >
          <PairingCode host={host} />
        </WizardStep>
      );
    default:
      return (
        <WizardStep
          {...shared}
          question={ONLINE_WORDS.door.question(BRAIN.name)}
          hint={ONLINE_WORDS.door.hint}
          nextLabel={ONLINE_WORDS.door.finish}
          onNext={() => onFinish(host)}
          onBack={() => setStep(4)}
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
