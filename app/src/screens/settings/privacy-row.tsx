import { ShieldCheckIcon } from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import { useNotes } from "@/hooks/use-notes.ts";
import { OpenRow } from "./open-row.tsx";
import { locksLine, privacyLine } from "./settings-text.ts";
import type { SettingsState } from "./use-settings.ts";

export function PrivacyRow({ settings }: { settings: SettingsState }) {
  const { away, privacy } = settings;
  const notes = useNotes();
  const facts = [privacyLine(away, privacy.loaded), notes && locksLine(notes)];
  return (
    <OpenRow
      page="privacy"
      icon={ShieldCheckIcon}
      title={copy.privacy.title}
      sub={facts.filter(Boolean).join(" · ") || undefined}
    />
  );
}
