import type { Group, GroupsResponse, HelperState } from "@shared/groups/index.ts";
import { onLock } from "@/lib/lock/vault.ts";
import { META } from "@/lib/storage/keys.ts";
import { getMeta, setMeta } from "@/lib/storage/store.ts";
import { api } from "./api.ts";
import { pendingKeeps } from "./group-writes.ts";

export interface GroupsSnapshot {
  helper: HelperState;
  groups: Group[];
  older: number;
}

export interface GroupsState {
  data: GroupsSnapshot | null;
  closed: ReadonlyMap<string, string>;
}

const EMPTY: GroupsState = { data: null, closed: new Map() };
let state = EMPTY;
let latest = 0;
const listeners = new Set<() => void>();

function publish(next: GroupsState) {
  state = next;
  listeners.forEach((fn) => fn());
}

export function onGroupsChange(fn: () => void) {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}

export function groupsState(): GroupsState {
  return state;
}

export function resetGroups() {
  latest += 1;
  publish(EMPTY);
}
onLock(resetGroups);

function isGroups(data: unknown): data is GroupsResponse {
  const d = data as Partial<GroupsResponse> | null;
  return !!d && typeof d.helper === "string" && Array.isArray(d.groups);
}

async function stillClosed(groups: Group[]): Promise<Map<string, string>> {
  const pending = new Set((await pendingKeeps()).map((p) => p.id));
  const open = new Set(groups.map((g) => g.id));
  return new Map([...state.closed].filter(([id]) => !open.has(id) || pending.has(id)));
}

async function fromCache(mine: number) {
  if (state.data) return;
  const kept = await getMeta<GroupsSnapshot>(META.groups).catch(() => undefined);
  if (kept && !state.data && mine === latest) publish({ ...state, data: kept });
}

async function fetchGroups(mine: number): Promise<GroupsSnapshot | null> {
  const asked = api<GroupsResponse>("/api/groups");
  await fromCache(mine);
  const res = await asked;
  if (!res.ok || !isGroups(res.data) || mine !== latest) return state.data;
  const data = { helper: res.data.helper, groups: res.data.groups, older: res.data.older ?? 0 };
  const closed = await stillClosed(data.groups);
  if (mine !== latest) return state.data;
  publish({ data, closed });
  await setMeta(META.groups, data).catch(() => undefined);
  return data;
}

export function loadGroups(): Promise<GroupsSnapshot | null> {
  latest += 1;
  return fetchGroups(latest).catch(() => state.data);
}

export function hideGroup(group: Group) {
  const note = group.kind === "split" ? group.source.note : "";
  publish({ ...state, closed: new Map([...state.closed, [group.id, note]]) });
}

export function showGroup(id: string) {
  publish({ ...state, closed: new Map([...state.closed].filter(([key]) => key !== id)) });
}

export function markReading(id: string) {
  const data = state.data;
  if (!data) return;
  const groups = data.groups.map((g): Group => (g.id === id ? { ...g, state: "waiting" } : g));
  publish({ ...state, data: { ...data, groups } });
}
