import type { OutsideLink } from "@shared/outside.ts";
import { toast } from "@/components/toast/toast-store.ts";
import { api } from "@/lib/sync/api.ts";
import { loadPullJobs, type PullJob } from "@/lib/sync/pull-jobs.ts";
import { copy } from "@/content/index.ts";

export function openOutside(link: OutsideLink): void {
  window.open(link.url, "_blank", "noopener,noreferrer");
}

export async function refreshOutside(link: OutsideLink, job: PullJob): Promise<void> {
  const res = await api("/api/jobs/retry", { body: { id: job.id } });
  if (!res.ok) {
    toast(res.offline ? copy.states.offlineTitle : res.error, { tone: "error" });
    return;
  }
  toast(copy.outside.refreshing(link.title));
  await loadPullJobs();
}
