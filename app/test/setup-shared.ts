import { afterAll, vi } from "vitest";
import { clearToasts } from "@/components/toast/toast-store.ts";
import { resetPending } from "@/lib/notes/pending-subjects.ts";
import { stopRouter } from "@/lib/platform/router.ts";
import { resetChanges } from "@/lib/sync/changes.ts";
import { resetGroups } from "@/lib/sync/groups.ts";
import { resetLanding } from "@/lib/sync/landing.ts";
import { resetNoteJobs } from "@/lib/sync/note-jobs.ts";
import { resetPullJobs } from "@/lib/sync/pull-jobs.ts";
import { resetServerGuesses } from "@/lib/sync/server-guesses.ts";
import { resetSyncState } from "@/lib/sync/sync.ts";

const resets = [
  resetPending,
  resetChanges,
  resetGroups,
  resetLanding,
  resetNoteJobs,
  resetPullJobs,
  resetServerGuesses,
  resetSyncState,
  clearToasts,
  stopRouter,
];

afterAll(async () => {
  vi.unstubAllGlobals();
  if (!("document" in globalThis)) return;
  const { closeSheets } = await import("./close-sheets.ts");
  await closeSheets();
  resets.forEach((reset) => reset());
  history.replaceState(null, "", "/");
  localStorage.clear();
  sessionStorage.clear();
  document.body.style.pointerEvents = "";
});
