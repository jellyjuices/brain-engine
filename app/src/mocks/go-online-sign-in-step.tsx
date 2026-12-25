import { Stepper, type StepperStep } from "@/components/stepper/stepper.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { ONLINE_WORDS, SIGN_IN_PROBLEMS } from "./go-online-data.ts";
import { GoOnlineFacts } from "./go-online-facts.tsx";
import { GoOnlineProblem } from "./go-online-problem.tsx";
import { GoOnlineRoute } from "./go-online-route.tsx";
import type { WizardShared } from "./go-online-run-step.tsx";
import type { MockSignIn, SignInState } from "./go-online-sign-in.ts";
import styles from "./go-online-mock.module.css";

const words = ONLINE_WORDS.signIn;

const NEXT: Record<SignInState, string> = {
  idle: words.next,
  waiting: words.next,
  failed: words.reopen,
  offline: ONLINE_WORDS.tryAgain,
};

const STEPS: Record<Exclude<SignInState, "idle">, StepperStep[]> = {
  waiting: [
    { title: words.open, state: "done" },
    { title: words.finish, state: "busy", detail: words.finishHint },
  ],
  failed: [
    { title: words.open, state: "done" },
    {
      title: words.finish,
      state: "failed",
      detail: <GoOnlineProblem {...SIGN_IN_PROBLEMS.failed} />,
    },
  ],
  offline: [
    {
      title: words.open,
      state: "failed",
      detail: <GoOnlineProblem {...SIGN_IN_PROBLEMS.offline} />,
    },
    { title: words.finish, state: "waiting" },
  ],
};

export function GoOnlineSignInStep({
  shared,
  signIn: { state, start },
}: {
  shared: WizardShared;
  signIn: MockSignIn;
}) {
  const idle = state === "idle";
  const stopped = state === "failed" || state === "offline";
  return (
    <WizardStep
      {...shared}
      question={idle && !shared.nested ? words.question : words.next}
      hint={idle && !shared.nested ? words.hint : undefined}
      nextLabel={NEXT[state]}
      nextBrand="cloudflare"
      nextBusy={state === "waiting"}
      nextBusyLabel={words.busy}
      onNext={start}
      skipLabel={stopped ? ONLINE_WORDS.finishLater : words.skip}
      onSkip={shared.onLeave}
    >
      <GoOnlineRoute />
      <div aria-live="polite" className={idle ? undefined : styles.steps}>
        {idle ? <GoOnlineFacts /> : <Stepper label={words.next} steps={STEPS[state]} />}
      </div>
    </WizardStep>
  );
}
