import { helperConfig } from "../../helper/config.ts";
import { isGroupJob, openGroups } from "../../helper/groups.ts";
import { keepItems, type Moves } from "../../helper/keep.ts";
import { queueAnswers } from "../../helper/queue.ts";
import { helperAnswering } from "../../helper/runner.ts";
import { findJob, isClosed, undoneIds } from "../../helper/store.ts";
import type { GroupsResponse, HelperState, Job, KeepResponse, QueueGroupsResponse } from "../api-types-jobs.ts";
import { HttpError } from "../server-auth.ts";
import { asUserError, type Ctx, safeNotePath, text, textList } from "../server-context.ts";

const helperState = (on: boolean): HelperState => (!on ? "off" : helperAnswering() ? "on" : "not answering");

export function groupsRoute(c: Ctx): GroupsResponse {
  const on = !!helperConfig();
  const kind = c.url.searchParams.get("kind");
  const note = c.url.searchParams.get("note");
  const groups = openGroups(c.root, on).filter((g) => (!kind || g.kind === kind) && (!note || g.source.note === note));
  return { helper: helperState(on), groups };
}

function readyGroup(c: Ctx): Job {
  const id = text(c.body.id, "id")!;
  const job = findJob(c.root, id);
  if (!job || !isGroupJob(job)) throw new HttpError(404, `No group ${id}.`);
  if (isClosed(job, undoneIds(c.root))) throw new HttpError(409, "This group is done already.");
  if (job.state === "waiting" || job.state === "working") throw new HttpError(409, "This group is not ready yet.");
  return job;
}

function checkRun(c: Ctx, job: Job): void {
  const run = c.body.run;
  if (run === undefined) return;
  if (typeof run !== "number") throw new HttpError(400, `"run" must be a number.`);
  if (run !== job.tries) throw new HttpError(409, "The helper read this again since you opened it. Look again.");
}

function keptIds(c: Ctx, job: Job): string[] {
  const keep = textList(c.body.keep, "keep");
  if (!keep) throw new HttpError(400, `Missing "keep".`);
  const odd = keep.find((id) => !job.items?.some((i) => i.id === id));
  if (odd) throw new HttpError(400, `No item ${odd} in this group.`);
  return keep;
}

function movesOf(c: Ctx, keep: readonly string[]): Moves {
  const raw = c.body.into ?? {};
  if (typeof raw !== "object" || Array.isArray(raw)) throw new HttpError(400, `"into" must map item ids to subject paths.`);
  return Object.fromEntries(
    Object.entries(raw).map(([id, path]) => {
      if (!keep.includes(id)) throw new HttpError(400, `Item ${id} is not kept.`);
      return [id, safeNotePath(text(path, `into.${id}`)!, true)];
    }),
  );
}

export function keepGroupRoute(c: Ctx): KeepResponse {
  const job = readyGroup(c);
  checkRun(c, job);
  const keep = keptIds(c, job);
  const moves = movesOf(c, keep);
  return { group: job.id, ...asUserError(() => keepItems(c.root, job, keep, moves)) };
}

export function queueGroupsRoute(c: Ctx): QueueGroupsResponse {
  if (!helperConfig()) return { helper: "off", queued: 0 };
  return { helper: "on", queued: queueAnswers(c.root) };
}
