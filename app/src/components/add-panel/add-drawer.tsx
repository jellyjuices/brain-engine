import { MentionSuggestions } from "@/components/mention-suggestions/mention-suggestions.tsx";
import { DateChip } from "./date-chip.tsx";
import type { useAddText } from "./use-add-text.ts";

type AddDrawerProps = Pick<ReturnType<typeof useAddText>, "mentions" | "when"> & {
  journal: boolean;
};

export function AddDrawer({ mentions, when, journal }: AddDrawerProps) {
  if (mentions.kind && mentions.suggestions.length > 0) {
    return (
      <MentionSuggestions
        kind={mentions.kind}
        suggestions={mentions.suggestions}
        onPick={mentions.pick}
      />
    );
  }
  if (when.open) {
    return (
      <MentionSuggestions
        kind="date"
        suggestions={when.suggestions}
        onPick={(s) => when.set(s.value)}
      />
    );
  }
  if (journal && when.date) return <DateChip date={when.date} onRemove={when.clear} />;
  return null;
}
