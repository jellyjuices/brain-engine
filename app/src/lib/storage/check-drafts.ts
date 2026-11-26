import type { CheckDraft } from "@/lib/notes/found-check.ts";
import { readDraft, storeDraft } from "./drafts.ts";
import { META } from "./keys.ts";

function draftId(groupId: string): string {
  return `${META.checkDraft}${groupId}`;
}

export async function readCheckDraft(groupId: string, run: number): Promise<CheckDraft | null> {
  const saved = await readDraft<CheckDraft>(draftId(groupId));
  return saved?.run === run ? saved : null;
}

export function storeCheckDraft(groupId: string, draft: CheckDraft | null): Promise<void> {
  return storeDraft(draftId(groupId), draft);
}
