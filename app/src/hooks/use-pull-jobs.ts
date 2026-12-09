import { useEffect, useSyncExternalStore } from "react";
import {
  loadPullJobsOnce,
  onPullJobsChange,
  pullJobs,
  type PullJob,
} from "@/lib/sync/pull-jobs.ts";

export function usePullJobs(on: boolean): ReadonlyMap<string, PullJob> {
  const jobs = useSyncExternalStore(onPullJobsChange, pullJobs);
  useEffect(() => {
    if (on) loadPullJobsOnce();
  }, [on]);
  return jobs;
}
