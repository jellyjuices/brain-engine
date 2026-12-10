import { MentionSuggestions } from "./mention-suggestions.tsx";
import type { useMentions } from "./use-mentions.ts";

export function MentionDrawer({ mentions }: { mentions: ReturnType<typeof useMentions> }) {
  if (!mentions.kind || mentions.suggestions.length === 0) return null;
  return (
    <MentionSuggestions
      kind={mentions.kind}
      suggestions={mentions.suggestions}
      onPick={mentions.pick}
    />
  );
}
