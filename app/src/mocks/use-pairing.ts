import { useEffect, useRef, useState } from "react";
import { PAIR_STARTS, tidyCode, type PairScenario } from "./pair-data.ts";

const FULL_CODE = 9;

export function usePairing(scenario: PairScenario, guess: string) {
  const start = PAIR_STARTS[scenario];
  const [code, setCode] = useState(start.code);
  const [name, setName] = useState(guess);
  const [message, setMessage] = useState({ text: start.message, info: start.info });
  const [busy, setBusy] = useState(false);
  const [paired, setPaired] = useState(scenario === "paired");
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);

  function checkCode(): boolean {
    const full = code.length === FULL_CODE;
    setMessage({ text: full ? "" : "Type all 8 letters and digits of the code.", info: false });
    return full;
  }

  function pair() {
    if (!checkCode()) return;
    if (!name.trim()) return setMessage({ text: "Name this device.", info: false });
    setBusy(true);
    timer.current = window.setTimeout(() => {
      setBusy(false);
      setPaired(true);
    }, 1200);
  }

  return {
    code,
    name,
    message,
    busy,
    paired,
    blocked: start.blocked ?? false,
    setCode: (typed: string) => setCode(tidyCode(typed)),
    setName,
    checkCode,
    pair,
  };
}

export type Pairing = ReturnType<typeof usePairing>;
