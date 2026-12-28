import { useState, useEffect } from "react";
import type { HelperState } from "@shared/groups/index.ts";
import { loadHelperState } from "@/lib/sync/ask-api.ts";

export function useHelperState(readAgain?: unknown): HelperState | null {
  const [state, setState] = useState<HelperState | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await loadHelperState();
      if (!cancelled) setState((last) => result ?? last ?? "off");
    }

    function onVisible() {
      if (document.visibilityState === "visible") void load();
    }

    void load();
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
    };
  }, [readAgain]);

  return state;
}
