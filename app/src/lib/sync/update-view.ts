import { addDays, isoDay } from "@shared/todos/dates.ts";
import { copy } from "@/content/index.ts";
import { niceDate } from "@/lib/notes/model.ts";
import { syncTime } from "./sync-text.ts";
import type { UpdateRead, UpdateRun, UpdateStatus, UpdateStep } from "./update-api.ts";

const MINUTE_MS = 60_000;
const DAY_MS = 24 * 60 * MINUTE_MS;

export type HomeView =
  | { kind: "running"; to: string; step: UpdateStep }
  | { kind: "failed"; to: string; hint: string }
  | { kind: "appFailed"; to: string; hint: string }
  | { kind: "git" }
  | { kind: "ready"; to: string }
  | { kind: "done"; to: string }
  | { kind: "idle" };

function joined(...sentences: (string | undefined)[]): string {
  return sentences.filter(Boolean).join(" ");
}

function endedView(run: UpdateRun, at: string): HomeView {
  const { to, reason } = run;
  if (run.state === "appFailed")
    return { kind: "appFailed", to, hint: joined(reason, copy.settings.appFailedHint(to)) };
  const age = Date.parse(at) - Date.parse(run.finished ?? "");
  return run.state === "done" && age < DAY_MS ? { kind: "done", to } : { kind: "idle" };
}

export function homeView({ status, at }: UpdateRead): HomeView {
  const { current, latest, ready, run, source } = status;
  if (source === "git") return { kind: "git" };
  if (run?.state === "running") return { kind: "running", to: run.to, step: run.step };
  if (ready && latest) {
    if (run?.state !== "failed" || run.to !== latest) return { kind: "ready", to: latest };
    const hint = joined(run.reason, copy.settings.versionBack(current));
    return { kind: "failed", to: latest, hint };
  }
  return run ? endedView(run, at) : { kind: "idle" };
}

function checkedWhen(checked: string, at: string): string {
  if (Date.parse(at) - Date.parse(checked) < MINUTE_MS) return copy.settings.justNow;
  const day = isoDay(new Date(checked));
  const today = isoDay(new Date(at));
  const time = syncTime(checked);
  if (day === today) return copy.settings.todayAt(time);
  if (day === addDays(today, -1)) return copy.settings.yesterdayAt(time);
  return copy.settings.dayAt(niceDate(day), time);
}

export function checkedText({ status, at }: UpdateRead): string {
  const { checked, checkFailed, ready } = status;
  if (!checked) return checkFailed ? copy.settings.couldNotCheckYet : copy.settings.notChecked;
  const when = checkedWhen(checked, at);
  if (checkFailed) return copy.settings.couldNotCheckSince(when);
  return ready ? copy.settings.checked(when) : copy.settings.upToDate(when);
}

export function newApp({ run }: UpdateStatus, appVersion: string): string | undefined {
  if (run?.state !== "done") return undefined;
  const older = appVersion.localeCompare(run.to, "en", { numeric: true }) < 0;
  return older ? run.to : undefined;
}
