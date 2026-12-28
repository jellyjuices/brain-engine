import { useRef } from "react";
import { loadChanges, type Changes } from "@/lib/sync/changes-api.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import { useLoaded } from "./use-loaded.ts";

export function useChanges(path: string): { loaded: Loaded<Changes>; retry: () => void } {
  const kept = useRef<{ path: string; value: Loaded<Changes> } | null>(null);

  async function load(): Promise<Loaded<Changes>> {
    const value = await loadChanges(path);
    if (value.kind === "ready") kept.current = { path, value };
    const lost = value.kind === "offline" || value.kind === "error";
    return lost && kept.current?.path === path ? kept.current.value : value;
  }

  return useLoaded(load, path);
}
