import { useState } from "react";
import { useOpenItem } from "@/shell/split/use-open-item.ts";

interface Listed {
  scope: string;
  path: string;
}

function pathOf(item: { path: string }): string {
  return item.path;
}

export function useKeptPath(
  items: readonly { path: string }[] | undefined,
  wanted: string,
  scope: string,
): string {
  const near = useOpenItem([...(items ?? [])], pathOf, wanted || null, scope);
  const [listed, setListed] = useState<Listed>({ scope, path: "" });
  const isListed = !!items?.some((item) => item.path === wanted);
  const kept = listed.scope === scope && listed.path === wanted ? wanted : "";
  const next = isListed ? wanted : kept;
  if (listed.scope !== scope || listed.path !== next) setListed({ scope, path: next });
  const hasLeft = !!items && !isListed && kept !== "";
  return hasLeft ? (near?.path ?? "") : wanted;
}
