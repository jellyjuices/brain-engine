import { useEffect, useState } from "react";
import { flushSync } from "react-dom";
import { api } from "@/lib/sync/api.ts";

export type PairCodeState =
  | { kind: "loading" }
  | { kind: "failed" }
  | { kind: "ready"; code: string; left: number; total: number; renewed: boolean };

interface CodeAnswer {
  code?: string;
  expires_in?: number;
}

interface HeldCode {
  code: string;
  total: number;
  ends: number;
  renewed: boolean;
}

export function usePairCode(): PairCodeState {
  const [state, setState] = useState<PairCodeState>({ kind: "loading" });

  useEffect(() => {
    let closed = false;
    let held: HeldCode | null = null;
    let answers = 0;
    let timer: number | undefined;

    function show() {
      window.clearTimeout(timer);
      if (!held) return;
      if (document.hidden) return setState({ kind: "loading" });
      const { code, total, ends, renewed } = held;
      const rest = ends - Date.now();
      const left = Math.ceil(rest / 1000);
      if (left <= 0 || left > total) return void ask();
      setState({ kind: "ready", code, total, left, renewed });
      timer = window.setTimeout(show, rest % 1000 || 1000);
    }

    async function ask() {
      held = null;
      setState({ kind: "loading" });
      const asked = Date.now();
      const res = await api<CodeAnswer>("/api/pair/code", { method: "POST" });
      if (closed) return;
      const { code, expires_in: total = 0 } = res.ok ? res.data : {};
      if (!code || !(total > 0)) return setState({ kind: "failed" });
      held = { code, total, ends: asked + total * 1000, renewed: answers++ > 0 };
      show();
    }

    function onVisibility() {
      flushSync(show);
    }

    document.addEventListener("visibilitychange", onVisibility);
    void ask();
    return () => {
      closed = true;
      window.clearTimeout(timer);
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, []);

  return state;
}
