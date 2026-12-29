import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { answerClaim, type DeviceClaim } from "@/lib/sync/claims-api.ts";

export type ClaimAnswer = Parameters<typeof answerClaim>[1];
type ClaimResult = "done" | "over" | "failed";

const GONE = 404;

export async function sendAnswer(
  { id, name }: DeviceClaim,
  answer: ClaimAnswer,
): Promise<ClaimResult> {
  const words = copy.devices;
  const res = await answerClaim(id, answer);
  if (res.ok) {
    if (answer === "refuse") toast(words.refused(name));
    return "done";
  }
  if (!res.offline && res.status === GONE) {
    toast(words.claimOver(name));
    return "over";
  }
  toast(answer === "approve" ? words.notApproved(name) : words.notRefused(name), {
    tone: "error",
    detail: res.offline ? copy.states.stillOffline : undefined,
  });
  return "failed";
}
