import { HouseLineIcon, LockKeyIcon, UserCircleIcon } from "@/components/icons/phosphor/index.ts";
import { Stepper, type StepperStep } from "@/components/stepper/stepper.tsx";
import { WizardStep } from "@/components/wizard-step/wizard-step.tsx";
import { ONLINE_WORDS, SIGN_IN_PROBLEMS } from "./go-online-data.ts";
import { GoOnlineProblem } from "./go-online-problem.tsx";
import { GoOnlineRoute } from "./go-online-route.tsx";
import type { WizardShared } from "./go-online-run-step.tsx";
import type { MockSignIn, SignInState } from "./go-online-sign-in.ts";
import { OnboardingPoints, type Point } from "./onboarding-points.tsx";
import styles from "./go-online-mock.module.css";

const { facts, signIn: words } = ONLINE_WORDS;

const FACTS: Point[] = [
  { icon: UserCircleIcon, title: facts.free, sub: facts.freeHint },
  { icon: LockKeyIcon, title: facts.lock, sub: facts.lockHint },
  { icon: HouseLineIcon, title: facts.stay, sub: facts.stayHint },
];

const HEADINGS: Record<SignInState, { question: string; nextLabel: string }> = {
  idle: { question: words.next, nextLabel: words.next },
  waiting: { question: words.next, nextLabel: words.next },
  failed: { question: words.failed, nextLabel: words.open },
  offline: { question: words.offline, nextLabel: ONLINE_WORDS.tryAgain },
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
      {...HEADINGS[state]}
      nextBrand="cloudflare"
      nextBusy={state === "waiting"}
      nextBusyLabel={words.busy}
      onNext={start}
      skipLabel={stopped ? ONLINE_WORDS.finishLater : ONLINE_WORDS.skip}
      onSkip={shared.onLeave}
    >
      <GoOnlineRoute />
      <div aria-live="polite" className={idle ? undefined : styles.steps}>
        {idle ? (
          <OnboardingPoints label={facts.label} points={FACTS} />
        ) : (
          <Stepper label={words.next} steps={STEPS[state]} />
        )}
      </div>
    </WizardStep>
  );
}
