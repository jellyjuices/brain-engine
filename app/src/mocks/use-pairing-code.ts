import { useEffect, useRef, useState } from "react";
import { asCode, WORKING_CODE } from "./pairing-data.ts";
import { EXPIRED_CODE, type LINK_PROBLEMS, type LinkScene } from "./pairing-words.ts";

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
  expired: "expired",
  offline: "offline",
};

export function usePairingCode(
  scene: LinkScene,
  accepted: string,
  onAccepted: () => void,
): PairingCode {
  const [code, setCode] = useState(BEGIN[scene] ? accepted : "");
  const [state, setState] = useState<CodeState>(BEGIN[scene] ?? "typing");
  const isChecking = state === "checking";

  function answer() {
    if (code !== accepted) return setState(code === EXPIRED_CODE ? "expired" : "wrong");
    setState("typing");
    onAccepted();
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
    setCode("");
    setState("typing");
  }

  return { code, state, type, send, clear };
}
