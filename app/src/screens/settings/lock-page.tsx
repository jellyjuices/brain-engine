import { List } from "@/components/list/list.tsx";
import { FingerprintRow } from "./fingerprint-row.tsx";
import { LockAfterRow } from "./lock-after-row.tsx";
import type { SettingsState } from "./use-settings.ts";

export function LockPage({ settings }: { settings: SettingsState }) {
  return (
    <List>
      <LockAfterRow onChange={settings.onLockChange} />
      <FingerprintRow onChange={settings.onLockChange} />
    </List>
  );
}
