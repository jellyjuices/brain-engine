import type { FormatState } from "@/lib/notes/format-state.ts";
import type { TriggerKind } from "@/lib/notes/mention.ts";
import type { AddToolbarPressed } from "./add-toolbar.tsx";

export function toolPressed(
  words: { formats: FormatState; mentions: { kind?: TriggerKind; suggestions: unknown[] } },
  date = false,
): AddToolbarPressed {
  const open = words.mentions.suggestions.length > 0;
  return {
    ...words.formats,
    tag: open && words.mentions.kind === "tag",
    date,
    mention: open && words.mentions.kind === "mention",
  };
}
