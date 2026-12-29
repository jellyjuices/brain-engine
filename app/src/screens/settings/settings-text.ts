import { copy } from "@/content/index.ts";
import type { LockAfterId } from "@/lib/lock/lock-after.ts";
import { lockedCount, privateWords } from "@/lib/notes/locks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { lastAiChoice } from "@/lib/platform/ai-choice.ts";
import type { Loaded } from "@/lib/sync/loaded.ts";
import type { PrivacyView } from "@/lib/sync/privacy-api.ts";
import { pastTime } from "@/lib/sync/update-view.ts";

export function lockText(after: LockAfterId): string {
  if (after === "never") return copy.settings.neverLocks;
  return copy.settings.locksAfter(copy.settings.lockAfterOptions[after]);
}

export function lastReachedText(lastSync?: string): string {
  if (!lastSync) return copy.settings.notReached;
  return copy.settings.lastReached(pastTime(lastSync, new Date().toISOString()));
}

export function aiLine({ ai, agent }: PrivacyView): string {
  const words = copy.privacy.ai;
  if (!agent) return words.noAgent;
  if (!ai) return words.readsNone;
  const reads = { claude: words.readsClaude, local: words.readsLocal, other: words.readsApp };
  return reads[agent.kind](agent.name);
}

function aiState(ai: boolean | undefined): string | undefined {
  if (ai === undefined) return undefined;
  return ai ? copy.privacy.aiOn : copy.privacy.aiOff;
}

export function locksLine(notes: readonly StoredNote[]): string | undefined {
  return privateWords()?.length ? copy.privacy.locked.count(lockedCount(notes)) : undefined;
}

export function privacyLine(away: boolean, loaded: Loaded<PrivacyView>): string | undefined {
  if (away) return aiState(lastAiChoice());
  if (loaded.kind !== "ready") return undefined;
  return loaded.data.agent ? aiState(loaded.data.ai) : copy.privacy.noAgent;
}
