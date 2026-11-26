import type { Group } from "@shared/groups/index.ts";
import { useGroups } from "@/hooks/use-groups.ts";

export function useReadySplit(path: string): Group | undefined {
  const { data, closed } = useGroups();
  return data?.groups.find(
    (g) => g.kind === "split" && g.source.note === path && g.state === "ready" && !closed.has(g.id),
  );
}
