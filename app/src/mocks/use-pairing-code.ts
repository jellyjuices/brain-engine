import { useEffect, useRef, useState } from "react";
import { asCode, WORKING_CODE } from "./pairing-data.ts";
import { ENDED_CODE, type LINK_PROBLEMS, type LinkScene } from "./pairing-words.ts";

const TRIES = 5;
const ANSWER_MS = 900;

export type CodeProblem = keyof typeof LINK_PROBLEMS;
export type CodeState = "typing" | "checking" | CodeProblem;

export interface PairingCode {
  code: string;
  state: CodeState;
  type: (typed: string) => void;
  send: (code: string) => void;
  clear: () => void;
}

const BEGIN: Partial<Record<LinkScene, CodeState>> = {
  qr: "checking",
  ended: "ended",
  offline: "offline",
  tooMany: "tooMany",
};

export function usePairingCode(
  scene: LinkScene,
  accepted: string,
  onAccepted: () => void,
): PairingCode {
  const [code, setCode] = useState(BEGIN[scene] ? accepted : "");
  const [state, setState] = useState<CodeState>(BEGIN[scene] ?? "typing");
  const tries = useRef(0);
  const isChecking = state === "checking";

  function answer() {
    if (code === accepted) {
      setState("typing");
      return onAccepted();
    }
    if (code === ENDED_CODE) return setState("ended");
    tries.current += 1;
    setState(tries.current < TRIES ? "wrong" : "tooMany");
  }

  const onAnswer = useRef(answer);
  useEffect(() => {
    onAnswer.current = answer;
  });

  useEffect(() => {
    if (!isChecking) return;
    const timer = setTimeout(() => onAnswer.current(), ANSWER_MS);
    return () => clearTimeout(timer);
  }, [isChecking]);

  function send(full: string) {
    setCode(full);
    setState("checking");
  }

  function type(typed: string) {
    if (isChecking) return;
    const next = asCode(typed);
    if (next.length === WORKING_CODE.length) return send(next);
    setCode(next);
    setState("typing");
  }

  function clear() {
    if (state === "tooMany") tries.current = 0;
    setCode("");
    setState("typing");
  }

  return { code, state, type, send, clear };
}
