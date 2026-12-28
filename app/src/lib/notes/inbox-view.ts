import { tagsInLine } from "@shared/tags/index.ts";
import { splitWhen } from "@shared/todos/index.ts";
import type { LiveState } from "@/lib/sync/live-state.ts";
import type { OutboxItem } from "@/lib/sync/outbox.ts";
import { inboxRows, type Found, type InboxRow } from "./found-rows.ts";

export type PendingState = "waiting" | "sending" | "saving";

export interface PendingAdd {
  item: OutboxItem;
  state: PendingState;
}

export interface InboxView {
  pending: PendingAdd[];
  rows: InboxRow[];
  older: number;
  count: number;
}

function skipsInbox(text: string, tags: readonly string[] = []): boolean {
  const tagged = tags.length > 0 || tagsInLine(text).length > 0;
  return tagged && !!splitWhen(text).when;
}

function staysInInbox(item: OutboxItem): boolean {
  const p = item.payload as { text?: string; tags?: string[]; about?: string };
  if (item.kind === "journal") return !p.about;
  if (item.kind === "voice") return true;
  return item.kind === "inbox" && !skipsInbox(p.text ?? "", p.tags);
}

export function inboxView(
  live: LiveState,
  found: Found[],
  older: number,
  offline: boolean,
): InboxView {
  const sendState: PendingState = offline ? "waiting" : "sending";
  const pending = [
    ...live.waiting.filter(staysInInbox).map((item) => ({ item, state: sendState })),
    ...live.landed
      .filter((l) => staysInInbox(l.item))
      .map((l): PendingAdd => ({ item: l.item, state: "saving" })),
  ];
  const rows = live.notes ? inboxRows(live.notes, found) : [];
  return { pending, rows, older, count: rows.length + pending.length };
}
