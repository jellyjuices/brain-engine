import { useState, useEffect } from "react";
import type { HelperState } from "@shared/groups/index.ts";
import { loadHelperState } from "@/lib/sync/ask-api.ts";

export function useHelperState(): HelperState | null {
  const [state, setState] = useState<HelperState | null>(null);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      const result = await loadHelperState();
      if (!cancelled) {
        setState(result);
      }
    }

    load();

    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
