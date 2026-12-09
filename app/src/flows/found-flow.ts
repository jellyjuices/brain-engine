import type { Group } from "@shared/groups/index.ts";
import { pickSortSubject } from "@/components/picker-sheet/subject-picker-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import {
  keepPayload,
  keptPlaces,
  subjectMove,
  type CheckDraft,
  type CheckItem,
  type Move,
} from "@/lib/notes/found-check.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { back } from "@/lib/platform/router.ts";
import { storeCheckDraft } from "@/lib/storage/check-drafts.ts";
import { api } from "@/lib/sync/api.ts";
import { queueKeep } from "@/lib/sync/group-writes.ts";
import { groupsState, hideGroup, loadGroups, markReading, showGroup } from "@/lib/sync/groups.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { sameSubject } from "./inbox-flow.ts";
import { saveFlow } from "./save-flow.ts";
import { copy } from "@/content/index.ts";

function failed(res: { offline: boolean; error?: string }) {
  toast(res.offline ? copy.states.offlineTitle : (res.error ?? copy.toast.failed), {
    tone: "error",
  });
}

export async function retryFound(group: Group): Promise<void> {
  const res = await api("/api/jobs/retry", { body: { id: group.id } });
  if (!res.ok) return failed(res);
  markReading(group.id);
  const fresh = await loadGroups();
  if (fresh?.helper === "not answering") toast(copy.found.notRunning, { tone: "error" });
}

export async function stopFound(group: Group): Promise<void> {
  const res = await api("/api/jobs/stop", { body: { id: group.id } });
  if (!res.ok) return failed(res);
  toast(copy.found.stopped);
  await loadGroups();
}

export async function findOlder(): Promise<void> {
  const res = await api("/api/groups/queue", { body: {} });
  if (!res.ok) return failed(res);
  await loadGroups();
}

export async function pickFoundSubject(notes: StoredNote[]): Promise<Move | null> {
  const pick = await pickSortSubject(copy.sort.pickSubject);
  if (!pick) return null;
  if ("note" in pick) return subjectMove(pick.note);
  const same = sameSubject(notes, pick.type, pick.name);
  return same ? subjectMove(same) : { type: pick.type, name: pick.name };
}

function isOpenHere(id: string): boolean {
  const { data, closed } = groupsState();
  return !closed.has(id) && !!data?.groups.some((g) => g.id === id && g.state === "ready");
}

async function reopen(group: Group): Promise<void> {
  showGroup(group.id);
  await flush();
  await loadGroups();
}

export async function keepFound(group: Group, draft: CheckDraft, items: CheckItem[]) {
  const places = keptPlaces(items);
  await saveFlow(
    async () => {
      const item = await queueKeep(keepPayload(group, draft, items));
      hideGroup(group);
      return item;
    },
    places.length ? copy.found.addedTo(places) : { message: copy.found.nothingAdded, undo: false },
    true,
    () => reopen(group),
  );
  await loadGroups();
  if (isOpenHere(group.id)) return;
  await storeCheckDraft(group.id, null);
  back();
}
