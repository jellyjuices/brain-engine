import { useEffect, useRef, useState } from "react";
import {
  NEW_VERSION,
  OLD_VERSION,
  UPDATE_FAILURES,
  UPDATE_STEPS,
  type UpdateScenario,
} from "./update-data.ts";
import { useStepRun } from "./use-step-run.ts";

type Check = "idle" | "checking" | "failed";

const HAS_UPDATE: UpdateScenario[] = ["ready", "badDownload", "putBack", "appNotOnline"];

export function useUpdate(scenario: UpdateScenario) {
  const [found, setFound] = useState(HAS_UPDATE.includes(scenario));
  const [check, setCheck] = useState<Check>("idle");
  const [started, setStarted] = useState(false);
  const failure = UPDATE_FAILURES[scenario];
  const run = useStepRun(UPDATE_STEPS.length, failure?.step ?? null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function checkNow() {
    setCheck("checking");
    timer.current = window.setTimeout(() => {
      const fails = scenario === "checkFailed";
      setCheck(fails ? "failed" : "idle");
      setFound(!fails);
    }, 1500);
  }

  const serverHasNew = run.done || (run.failed && failure?.retryFrom === failure?.step);

  return {
    version: serverHasNew ? NEW_VERSION : OLD_VERSION,
    found,
    check,
    checkNow,
    started,
    failure,
    run,
    start: () => {
      setStarted(true);
      run.start();
    },
    retry: () => run.retry(failure?.retryFrom),
  };
}

export type UpdateState = ReturnType<typeof useUpdate>;
