import { useEffect, useState } from "react";

const SIGN_IN_MS = 2600;

export type SignInOutcome = "ok" | "failed" | "offline";
export type SignInState = "idle" | "waiting" | "failed" | "offline";

export interface MockSignIn {
  state: SignInState;
  start: () => void;
}

export function useMockSignIn(firstTry: SignInOutcome, onDone: () => void): MockSignIn {
  const [state, setState] = useState<SignInState>("idle");
  const [tries, setTries] = useState(0);

  useEffect(() => {
    if (state !== "waiting") return;
    const timer = setTimeout(() => {
      if (firstTry === "failed" && tries === 1) return setState("failed");
      setState("idle");
      onDone();
    }, SIGN_IN_MS);
    return () => clearTimeout(timer);
  }, [state, firstTry, tries, onDone]);

  function start() {
    setTries(tries + 1);
    setState(firstTry === "offline" && tries === 0 ? "offline" : "waiting");
  }

  return { state, start };
}
