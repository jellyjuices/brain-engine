import { ArrowsClockwiseIcon, LockKeyIcon } from "@/components/icons/phosphor/index.ts";
import { List } from "@/components/list/list.tsx";
import { copy } from "@/content/index.ts";
import { CareRow } from "./care-row.tsx";
import { DeviceRow } from "./device-row.tsx";
import { OpenRow } from "./open-row.tsx";
import { lockText } from "./settings-text.ts";
import { useFingerprintSupport } from "./use-fingerprint-support.ts";
import type { SettingsState } from "./use-settings.ts";

export function AppPage({ settings }: { settings: SettingsState }) {
  const { lock, update, waiting } = settings;
  const hasFingerprint = useFingerprintSupport();
  const lockFacts = [
    lockText(lock.after),
    hasFingerprint && copy.settings.fingerprintOnOff(lock.fingerprint),
  ];
  return (
    <>
      <List>
        <OpenRow
          page="app/lock"
          icon={LockKeyIcon}
          title={copy.settings.lock}
          sub={lockFacts.filter(Boolean).join(" · ")}
        />
        <OpenRow
          page="app/unsent"
          icon={ArrowsClockwiseIcon}
          title={waiting ? copy.common.syncing : copy.sync.allSynced}
          sub={waiting ? copy.settings.unsent(waiting) : undefined}
        />
      </List>
      <List>
        <CareRow />
        <DeviceRow loaded={update.loaded} />
      </List>
    </>
  );
}
