import { useEffect, useRef, useState } from "react";
import { asCode, WORKING_CODE } from "./pairing-data.ts";
import { ENDED_CODE, type LinkScene } from "./pairing-words.ts";

const TRIES = 5;
const ANSWER_MS = 900;

export type CodeState = "typing" | "checking" | "wrong" | "ended" | "offline" | "tooMany";

export interface PairingCode {
  code: string;
  state: CodeState;
  type: (typed: string) => void;
  send: (code: string) => void;
  clear: () => void;
}

const BEGIN: Partial<Record<LinkScene, { code: string; state: CodeState }>> = {
  ended: { code: ENDED_CODE, state: "ended" },
  offline: { code: WORKING_CODE, state: "offline" },
  tooMany: { code: "", state: "tooMany" },
};

export function usePairingCode(
  scene: LinkScene,
  accepted: string,
  onAccepted: () => void,
): PairingCode {
  const begin = BEGIN[scene];
  const [code, setCode] = useState(begin?.code ?? "");
  const [state, setState] = useState<CodeState>(begin?.state ?? "typing");
  const tries = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  function answer(sent: string) {
    if (sent !== accepted) {
      if (sent === ENDED_CODE) return setState("ended");
      tries.current += 1;
      return setState(tries.current < TRIES ? "wrong" : "tooMany");
    }
    setState("typing");
    onAccepted();
  }

  function send(full: string) {
    setCode(full);
    setState("checking");
    clearTimeout(timer.current);
    timer.current = setTimeout(() => answer(full), ANSWER_MS);
  }

  function type(typed: string) {
    if (state === "checking") return;
    const next = asCode(typed);
    if (next.length === WORKING_CODE.length) return send(next);
    setCode(next);
    setState("typing");
  }

  function clear() {
    clearTimeout(timer.current);
    if (state === "tooMany") tries.current = 0;
    setCode("");
    setState("typing");
  }

  return { code, state, type, send, clear };
}
