import { useNotes } from "@/hooks/use-notes.ts";
import { useSendingAdds } from "@/hooks/use-sending-adds.ts";
import { inboxItems } from "@/lib/notes/capture.ts";

export function useUnsortedCount(): number {
  const notes = useNotes();
  const sending = useSendingAdds(notes);
  return (notes ? inboxItems(notes).length : 0) + sending.waiting.length + sending.landed.length;
}
