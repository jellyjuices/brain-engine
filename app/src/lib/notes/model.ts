import { addDays, isoDay as isoDate } from "@shared/todos/dates.ts";

export { addDays };

export interface StoredNote {
  path: string;
  type?: string;
  title: string;
  description: string;
  tags: string[];
  area?: string;
  status: string;
  due?: string;
  outcome?: string;
  modified: string;
  meta: Record<string, unknown>;
  body: string;
  hash: string;
}

export const ARCHIVE = ".archive";
export function isArchived(n: { path: string }) {
  return n.path.startsWith(`${ARCHIVE}/`);
}
export function folderOf(n: { path: string }) {
  return n.path.split("/")[0]!;
}
export function slugOf(path: string) {
  return path.slice(path.lastIndexOf("/") + 1).replace(/\.md$/, "");
}
export function isLive(n: StoredNote) {
  return !isArchived(n) && n.status !== "deprecated";
}

export function toStored(raw: Record<string, unknown>): StoredNote {
  const r = raw as Partial<StoredNote>;
  return {
    path: String(r.path),
    ...(r.type && { type: r.type }),
    title: r.title ?? slugOf(String(r.path)),
    description: r.description ?? "",
    tags: Array.isArray(r.tags) ? r.tags : [],
    ...(r.area && { area: r.area }),
    status: r.status ?? "stable",
    ...(r.due && { due: r.due }),
    ...(r.outcome && { outcome: r.outcome }),
    modified: r.modified ?? "",
    meta: r.meta ?? {},
    body: r.body ?? "",
    hash: r.hash ?? "",
  };
}

export function eventDue(n: StoredNote): string | undefined {
  if (n.type !== "Event" || ["done", "cancelled"].includes(String(n.meta.status))) return undefined;
  const d = n.meta.date;
  return typeof d === "string" && d ? d.slice(0, 10) : undefined;
}

export { extractLinks, resolveLink } from "@shared/links/index.ts";

export function isGoalPath(path: string) {
  return path.startsWith("goals/");
}

function segments(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

export function noteHref(path: string) {
  return `/${isGoalPath(path) ? "goal" : "note"}/${segments(path)}`;
}

export function timelineHref(path: string) {
  return `/timeline/${segments(path)}`;
}

export function noteEditHref(path: string) {
  return `/note/${segments(path)}?edit=1`;
}

export function todayIso() {
  return isoDate(new Date());
}

function at(iso: string) {
  return new Date(`${iso}T12:00:00`);
}

export function niceDate(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { month: "short", day: "numeric" }).format(at(iso));
}
export function longDate(iso: string) {
  return new Intl.DateTimeFormat("en-CA", { weekday: "short", month: "short", day: "numeric" })
    .format(at(iso))
    .replace(/,/g, "");
}
export function dateWithYear(iso: string) {
  return `${longDate(iso)} ${iso.slice(0, 4)}`;
}
