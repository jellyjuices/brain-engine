import { List } from "@/components/list/list.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { copy } from "@/content/index.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { FingerprintRow } from "@/screens/settings/fingerprint-row.tsx";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";
import type { UpdateStart } from "./update-data.ts";
import { UpdateDeviceRow } from "./update-device-row.tsx";
import { UpdateHomeServer } from "./update-home-server.tsx";
import styles from "./update-mock.module.css";
import { UpdateNotesSheet } from "./update-notes-sheet.tsx";
import { UPDATE_WORDS as W } from "./update-words.ts";
import { useUpdateMock } from "./use-update-mock.ts";

export function UpdateMock({ start }: { start: UpdateStart }) {
  const state = useUpdateMock(start);
  return (
    <main className={styles.screen} aria-label={copy.settings.title}>
      <PageHeader title={copy.settings.title} />
      <List>
        <FingerprintRow />
        <LockAfterRow />
        <CareRow />
      </List>
      <SectionHeader title={W.homeServer} />
      <div aria-live="polite">
        <UpdateHomeServer state={state} />
      </div>
      <SectionHeader title={W.thisDevice} />
      <List>
        <UpdateDeviceRow state={state} />
      </List>
      <UpdateNotesSheet state={state} />
      <p className={styles.label}>{W.label}</p>
    </main>
  );
}
