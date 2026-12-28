import { LOCAL } from "@/lib/storage/keys.ts";
import { api } from "@/lib/sync/api.ts";

const LINKED = "linked";
const DELETED = "deleted";

export function isDeletedDevice(): boolean {
  return localStorage.getItem(LOCAL.deviceLink) === DELETED;
}

export function noteLinked() {
  localStorage.setItem(LOCAL.deviceLink, LINKED);
}

export function forgetDeleted() {
  if (isDeletedDevice()) localStorage.removeItem(LOCAL.deviceLink);
}

export async function learnIfLinked(): Promise<void> {
  if (localStorage.getItem(LOCAL.deviceLink) === LINKED) return;
  const res = await api<{ devices?: { current: boolean }[] }>("/api/devices", { quiet401: true });
  if (res.ok && res.data.devices?.some((device) => device.current)) noteLinked();
}

async function clearNotes(): Promise<void> {
  const [{ clearStore }, { resetSyncState }] = await Promise.all([
    import("@/lib/storage/store.ts"),
    import("@/lib/sync/sync.ts"),
  ]);
  await clearStore();
  resetSyncState();
}

export async function clearIfDeleted(): Promise<void> {
  if (localStorage.getItem(LOCAL.deviceLink) === LINKED)
    localStorage.setItem(LOCAL.deviceLink, DELETED);
  if (isDeletedDevice()) await clearNotes();
}
