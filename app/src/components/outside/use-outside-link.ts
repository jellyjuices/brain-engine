import { useMemo } from "react";
import { outsideLinks } from "@shared/outside.ts";
import { usePullJobs } from "@/hooks/use-pull-jobs.ts";

export function useOutsideLink(text: string) {
  const link = useMemo(() => outsideLinks(text)[0], [text]);
  const job = usePullJobs(link !== undefined).get(link?.url ?? "");
  return { link, job };
}
