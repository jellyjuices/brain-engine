import { useFoundRows } from "@/hooks/use-found-rows.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { useSendingAdds } from "@/hooks/use-sending-adds.ts";
import { inboxItems } from "@/lib/notes/capture.ts";

export function useUnsortedCount(): number {
  const notes = useNotes();
  const sending = useSendingAdds(notes);
  const ready = useFoundRows(notes).rows.filter((r) => r.state === "ready").length;
  const captures = notes ? inboxItems(notes).length : 0;
  return captures + sending.waiting.length + sending.landed.length + ready;
}
