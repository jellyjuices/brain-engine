import { clearToasts } from "@/components/toast/toast-store.ts";
import { resetVault, unlockOnMac } from "@/lib/lock/vault.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { startRouter, stopRouter } from "@/lib/platform/router.ts";
import { LOCAL, META } from "@/lib/storage/keys.ts";
import { getNote, putNotes, setMeta } from "@/lib/storage/store.ts";
import { api } from "@/lib/sync/api.ts";
import { notePath } from "@/lib/sync/edit-send.ts";
import { resetSyncState, syncNow } from "@/lib/sync/sync.ts";
import { registerWrites } from "@/lib/sync/writes.ts";
import { serveStory } from "@/screens/settings/update-story-server.ts";
import { goalNotes } from "./desktop-goal-notes.ts";
import { subjectNotes } from "./desktop-notes.ts";
import { recordNotes } from "./desktop-record-notes.ts";
import { desktopServer } from "./desktop-server.ts";

const RECENT = ["Mika", "kitchen", "When does Theo come back?"];

let outside: typeof fetch = window.fetch;
let serve: typeof fetch = outside;

export async function showSample(view: string): Promise<void> {
  const full = view === "full";
  await resetVault();
  await unlockOnMac();
  resetSyncState();
  const notes = full ? [...subjectNotes(), ...recordNotes(), ...goalNotes()] : [];
  serve = desktopServer(notes, outside);
  await setMeta(META.recentSearches, full ? RECENT : []);
  await syncNow({ full: true });
}

function keepChoices() {
  const kept = [LOCAL.careOff, LOCAL.lockAfter, LOCAL.updateRun].map(
    (key) => [key, localStorage.getItem(key)] as const,
  );
  return () =>
    kept.forEach(([key, value]) =>
      value === null ? localStorage.removeItem(key) : localStorage.setItem(key, value),
    );
}

export async function openDesktopStory() {
  const { href } = location;
  const { state } = history;
  const restoreChoices = keepChoices();
  const stopUpdates = serveStory()();
  outside = window.fetch;
  window.fetch = (input, init) => serve(input, init);
  registerWrites();
  await showSample("full");
  history.replaceState({ depth: 0 }, "", "/todos");
  startRouter();
  return async () => {
    stopRouter();
    clearToasts();
    await resetVault();
    window.fetch = outside;
    stopUpdates();
    restoreChoices();
    history.replaceState(state, "", href);
  };
}

export async function saveStoryNote(path: string, change: Partial<StoredNote>): Promise<void> {
  const note = await getNote(path);
  if (!note) return;
  await putNotes([{ ...note, ...change }]);
  await api(notePath(path), { method: "PUT", body: change });
}
