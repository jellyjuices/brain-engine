import { isoDay } from "@shared/todos/index.ts";
import type { GoalRow, GoalTarget, GoalView } from "@shared/todos/index.ts";
import { isGoalView } from "@/lib/notes/goals.ts";
import { openRows, type TargetRequest } from "@/lib/notes/target-draft.ts";
import { api, type ApiResult } from "./api.ts";
import { changeFields } from "./goal-field-edits.ts";
import { readsSame } from "./goal-patch.ts";
import type { CrossOffPayload, GoalFieldsPayload, GoalTiePayload } from "./goal-writes.ts";
import { goalUrl } from "./goals-api.ts";
import { isPermanent, type OutboxItem } from "./outbox.ts";

type HasIt = (goal: GoalView, payload: never, day: string) => boolean;

interface Checked {
  res: ApiResult;
  goal?: GoalView;
}

function wasTicked(all: GoalRow[], text: string, day: string): boolean {
  const named = all.filter((one) => one.text === text);
  return named.every((one) => one.done) && named.some((one) => (one.doneAt ?? "") >= day);
}

function hasTick({ targets }: GoalView, { text, row }: CrossOffPayload, day: string): boolean {
  if (row === undefined) return wasTicked(targets, text, day);
  const rows = targets.filter((target) => target.text === text).flatMap((target) => target.rows);
  return wasTicked(rows, row, day);
}

function hasRows(target: GoalTarget, rows: { text: string }[]): boolean {
  const words = openRows(target).map((row) => row.text);
  return JSON.stringify(words) === JSON.stringify(rows.map((row) => row.text));
}

function hasTarget({ targets }: GoalView, request: TargetRequest): boolean {
  if ("remove" in request) return !targets.some((target) => target.text === request.was);
  const { text, was, rows } = request;
  const open = targets.filter((target) => !target.done);
  const isRenamed = was === text || !open.some((target) => target.text === was);
  return isRenamed && open.some((target) => target.text === text && hasRows(target, rows));
}

function hasTie({ ties }: GoalView, { to, kind }: GoalTiePayload): boolean {
  const tie = ties.find((one) => one.path === to);
  return (tie?.kind ?? "none") === kind;
}

function hasFields(goal: GoalView, fields: GoalFieldsPayload, day: string): boolean {
  return readsSame(goal, changeFields(goal, fields, day), fields);
}

const HAS_IT: Record<string, HasIt> = {
  "cross-off": hasTick,
  targets: hasTarget,
  "goal-ties": hasTie,
  "goal-fields": hasFields,
};

export async function checkRefusal(
  { kind, payload, created_at }: OutboxItem,
  path: string,
  res: ApiResult,
): Promise<Checked> {
  if (res.ok || res.offline || !isPermanent(res.status)) return { res };
  const latest = await api(goalUrl(path));
  if (!latest.ok) return { res: latest.offline || !isPermanent(latest.status) ? latest : res };
  if (!isGoalView(latest.data)) return { res };
  const isSaved = HAS_IT[kind]?.(latest.data, payload as never, isoDay(new Date(created_at)));
  return isSaved ? { res: { ok: true, status: 200, data: {} } } : { res, goal: latest.data };
}
