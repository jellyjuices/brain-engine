import type { Picked } from "@/lib/notes/live-marks.ts";
import type { Suggestion } from "@/lib/notes/mention.ts";

export function pickLink(s: Suggestion, picked: Picked) {
  if (s.kind === "tag") return "";
  if (s.kind === "date") return s.value;
  picked.names.push(s.title);
  return `@${s.title}`;
}
