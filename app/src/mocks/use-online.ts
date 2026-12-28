import { useEffect, useRef, useState } from "react";
import { firstStep, RUN_STEPS, type OnlineScenario } from "./online-data.ts";
import { useStepRun } from "./use-step-run.ts";

type SignIn = "idle" | "waiting" | "done" | "failed";

const FAILING_STEP = 3;

interface StepAction {
  label: string;
  disabled?: boolean;
  busy?: boolean;
  go: () => void;
}

export function useOnline(scenario: OnlineScenario, onFinish: () => void) {
  const first = firstStep(scenario);
  const [step, setStep] = useState(first);
  const [signIn, setSignIn] = useState<SignIn>(first > 0 ? "done" : "idle");
  const [willFail, setWillFail] = useState(scenario === "signInFailed");
  const [name, setName] = useState(scenario === "taken" ? "maple" : "maple-street");
  const [domain, setDomain] = useState<string | null>(null);
  const [password, setPassword] = useState("");
  const run = useStepRun(
    RUN_STEPS.length,
    scenario === "stepFailed" ? FAILING_STEP : null,
    first > 2 ? RUN_STEPS.length : 0,
  );
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  const taken = scenario === "taken" && domain === null && name === "maple";
  const address = domain ?? `brain.${name}.workers.dev`;

  function startSignIn() {
    setSignIn("waiting");
    timer.current = window.setTimeout(() => {
      setSignIn(willFail ? "failed" : "done");
      setWillFail(false);
    }, 2500);
  }

  function putOnline() {
    setStep(2);
    run.start();
  }

  function signInAction(): StepAction {
    if (signIn === "done") return { label: "Next", go: () => setStep(1) };
    const waiting = signIn === "waiting";
    return {
      label: waiting ? "Waiting for Cloudflare" : "Sign in to Cloudflare",
      busy: waiting,
      go: startSignIn,
    };
  }

  function runAction(): StepAction {
    if (run.failed) return { label: "Try again", go: () => run.retry() };
    if (run.done) return { label: "Next", go: () => setStep(3) };
    if (run.running) return { label: "Putting it online", busy: true, go: () => {} };
    return { label: "Put my brain online", go: run.start };
  }

  const actions: (() => StepAction)[] = [
    signInAction,
    () => ({
      label: "Put my brain online",
      disabled: taken || !password || !(domain ?? name).trim(),
      go: putOnline,
    }),
    runAction,
    () => ({ label: "Next", go: () => setStep(4) }),
    () => ({ label: "Done", go: onFinish }),
  ];

  return {
    step,
    setStep,
    signIn,
    name,
    setName,
    taken,
    domain,
    setDomain,
    password,
    setPassword,
    address,
    run,
    action: actions[step]!(),
  };
}

export type Online = ReturnType<typeof useOnline>;
