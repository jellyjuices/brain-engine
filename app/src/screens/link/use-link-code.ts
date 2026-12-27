import { useEffect, useState } from "react";
import { sendLinkCode, type CodeProblem } from "@/flows/link-flow.ts";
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
    setState(isFullCode(letters) ? "checking" : "typing");
  }

  function retry() {
    if (state === "offline" || state === "failed") return setState("checking");
    setCode("");
    setTyped(true);
    setState("typing");
  }

  return { code, state, typed, type, retry };
}
