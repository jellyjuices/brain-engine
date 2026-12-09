import { toSort, toSortCount } from "../../shared/inbox/index.ts";
import { loadAll } from "../core/files.ts";
import type { Note } from "../core/notes.ts";
import { helperConfig } from "../helper/config.ts";
import { openGroups } from "../helper/groups.ts";
import { DEFAULT_PORT } from "./server-auth.ts";

export const WEB_URL = (process.env.BRAIN_WEB_URL || `http://127.0.0.1:${DEFAULT_PORT}`).replace(
  /\/$/,
  "",
);
const POPOVER = { w: 400, h: 680 };

const facts = (n: Note) => ({
  path: n.path,
  type: typeof n.meta.type === "string" ? n.meta.type : undefined,
  sorted: n.meta.sorted,
  status: typeof n.meta.status === "string" ? n.meta.status : undefined,
  asks: n.meta.asks,
});

export function inboxCount(root: string): number {
  const helperOn = !!helperConfig();
  return toSortCount(
    toSort(loadAll(root), facts, { groups: openGroups(root, helperOn), helperOn }),
  );
}

export function render(root: string): string {
  const count = inboxCount(root);
  return `${count || ""} | sfimage=scribble href=${WEB_URL}/todos webview=true webvieww=${POPOVER.w} webviewh=${POPOVER.h}`;
}
