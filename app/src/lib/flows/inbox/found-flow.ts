import type { Group, NewSubject } from "@shared/groups/index.ts";
import {
  pickSortSubject,
  type SubjectPick,
} from "@/components/picker-sheet/subject-picker-sheet.tsx";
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
import { addPending, dropPending, pendingSubjects } from "@/lib/notes/pending-subjects.ts";
import { back } from "@/lib/platform/router.ts";
import { storeCheckDraft } from "@/lib/storage/check-drafts.ts";
import { api } from "@/lib/sync/api.ts";
import { queueKeep } from "@/lib/sync/group-writes.ts";
import { groupsState, hideGroup, loadGroups, markReading, showGroup } from "@/lib/sync/groups.ts";
import { loadNoteJobs, type NoteJob } from "@/lib/sync/note-jobs.ts";
import { flush } from "@/lib/sync/outbox.ts";
import { sameSubject } from "./inbox-flow.ts";
import { saveFlow } from "@/lib/flows/save/save-flow.ts";
import { copy } from "@/content/index.ts";

function failed(res: { offline: boolean; error?: string }) {
  toast(res.offline ? copy.states.offlineTitle : (res.error ?? copy.toast.failed), {
    tone: "error",
  });
}

async function sendJob(action: "retry" | "stop", id: string): Promise<boolean> {
  const res = await api(`/api/jobs/${action}`, { body: { id } });
  if (!res.ok) failed(res);
  return res.ok;
}

async function warnIfNotReady(): Promise<void> {
  const fresh = await loadGroups();
  if (fresh?.helper === "busy") toast(copy.found.busy, { tone: "error" });
  if (fresh?.helper === "not answering") toast(copy.found.notRunning, { tone: "error" });
}

export async function retryFound(group: Group): Promise<void> {
  if (!(await sendJob("retry", group.id))) return;
  markReading(group.id);
  await warnIfNotReady();
}

export async function readAgain(group: Group): Promise<void> {
  if (!(await sendJob("retry", group.id))) return;
  markReading(group.id);
  await storeCheckDraft(group.id, null);
  back();
  await warnIfNotReady();
}

export async function stopFound(group: Group): Promise<void> {
  if (!(await sendJob("stop", group.id))) return;
  toast(copy.found.stopped);
  await loadGroups();
}

export async function retryNoteJob(job: NoteJob): Promise<void> {
  if (!(await sendJob("retry", job.id))) return;
  await loadNoteJobs(job.note);
  await warnIfNotReady();
}

export async function stopNoteJob(job: NoteJob): Promise<void> {
  if (!(await sendJob("stop", job.id))) return;
  toast(copy.found.stopped);
  await loadNoteJobs(job.note);
}

export async function findOlder(): Promise<void> {
  const res = await api("/api/groups/queue", { body: {} });
  if (!res.ok) return failed(res);
  await loadGroups();
}

export async function pickFoundSubject(notes: StoredNote[]): Promise<Move | null> {
  const pick = await pickSortSubject(copy.sort.pickSubject, openProposals(notes));
  return pick && moveOf(notes, pick);
}

export function moveOf(notes: StoredNote[], pick: SubjectPick): Move {
  if ("note" in pick) return subjectMove(pick.note);
  const same = sameSubject(notes, pick.type, pick.name);
  if (same) return subjectMove(same);
  addPending(pick);
  return { type: pick.type, name: pick.name };
}

export function openProposals(notes: StoredNote[]): NewSubject[] {
  const proposed = (groupsState().data?.groups ?? []).flatMap((g) =>
    g.state === "ready" ? (g.items ?? []).flatMap((i) => (i.new ? [i.new] : [])) : [],
  );
  return pendingSubjects(proposed).filter((s) => !sameSubject(notes, s.type, s.name));
}

function madeBy(items: CheckItem[], draft: CheckDraft): NewSubject[] {
  return items.flatMap((i) => {
    const move = draft.moved[i.id];
    return i.kept && move && !("path" in move) ? [move] : [];
  });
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
  const made = madeBy(items, draft);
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
  dropPending(made);
  await storeCheckDraft(group.id, null);
  back();
}
