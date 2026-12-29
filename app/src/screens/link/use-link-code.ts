import { useEffect, useState } from "react";
import { sendLinkCode, type CodeProblem } from "@/lib/flows/link/link-flow.ts";
import { asCode, isFullCode } from "@/lib/lock/link-code.ts";

type CodeState = "typing" | "checking" | CodeProblem;

export function useLinkCode(arrived?: string) {
  const [code, setCode] = useState(arrived ?? "");
  const [typed, setTyped] = useState(!arrived);
  const [state, setState] = useState<CodeState>(arrived ? "checking" : "typing");
  const isChecking = state === "checking";

  useEffect(() => {
    if (!isChecking) return;
    let left = false;
    void sendLinkCode(code).then((problem) => {
      if (problem && !left) setState(problem);
    });
    return () => {
      left = true;
    };
  }, [isChecking, code]);

  function type(next: string) {
    if (isChecking) return;
    const letters = asCode(next);
    setCode(letters);
    setTyped(true);
    setState(isFullCode(letters) ? "checking" : "typing");
  }

  function send(scanned: string) {
    setCode(scanned);
    setTyped(false);
    setState("checking");
  }

  function retry() {
    if (state === "offline" || state === "failed") return setState("checking");
    type("");
  }

  return { code, state, typed, type, send, retry };
}
