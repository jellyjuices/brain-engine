import { createHash } from "node:crypto";
import { join } from "node:path";
import type { Alongside } from "../capture/actions.ts";
import { changeFiles } from "../core/log.ts";
import type { GoalIdea, Job } from "../interface/api-types-jobs.ts";
import { findJob, isClosed, listJobs, saveJob, undoneIds } from "./store.ts";


const jobFile = (id: string) => join(".brain", "jobs", `${id}.json`);

const hashOf = (text: string) => createHash("sha1").update(text).digest("hex").slice(0, 6);

function ideasOf(job: Job): GoalIdea[] {
  const seen = new Map<string, number>();
  return (job.goal_ideas ?? []).map((text) => {
    const nth = seen.get(text) ?? 0;
    seen.set(text, nth + 1);
    return { id: `${job.id}:${hashOf(text)}:${nth}`, text, note: job.note, at: job.closed!.slice(0, 10) };
  });
}

export function waitingIdeas(root: string): GoalIdea[] {
  const undone = undoneIds(root);
  return listJobs(root)
    .filter((j) => isClosed(j, undone))
    .sort((a, b) => b.closed!.localeCompare(a.closed!))
    .flatMap(ideasOf);
}

function clearing(root: string, id: string): Alongside {
  const idea = waitingIdeas(root).find((i) => i.id === id);
  const job = idea && findJob(root, id.split(":")[0]!);
  if (!idea || !job) throw new Error("This goal idea is gone already.");
  const at = ideasOf(job).findIndex((i) => i.id === id);
  const rest = job.goal_ideas!.filter((_, i) => i !== at);
  return { paths: [jobFile(job.id)], run: () => void saveJob(root, { ...job, goal_ideas: rest.length ? rest : undefined }) };
}

export function declineIdea(root: string, id: string): void {
  const { paths, run } = clearing(root, id);
  changeFiles(root, paths, "declined a goal idea", run);
}

export function ideaClearing(root: string, id: string | undefined): Alongside | undefined {
  return id && waitingIdeas(root).some((i) => i.id === id) ? clearing(root, id) : undefined;
}

export function clearIdeaAlone(root: string, alongside: Alongside): void {
  changeFiles(root, alongside.paths, "cleared a goal idea", alongside.run);
}
