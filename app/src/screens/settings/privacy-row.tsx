import { ShieldCheckIcon } from "@phosphor-icons/react";
import { copy } from "@/content/index.ts";
import { OpenRow } from "./open-row.tsx";
import { privacyLine } from "./settings-text.ts";
import type { SettingsState } from "./use-settings.ts";

export function PrivacyRow({ settings }: { settings: SettingsState }) {
  const { away, privacy } = settings;
  return (
    <OpenRow
      page="privacy"
      icon={ShieldCheckIcon}
      title={copy.privacy.title}
      sub={privacyLine(away, privacy.loaded)}
    />
  );
}
