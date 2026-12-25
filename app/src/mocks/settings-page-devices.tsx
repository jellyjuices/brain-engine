import { ArrowsClockwiseIcon, LockKeyIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import { lockAfter } from "@/lib/lock/lock-after.ts";
import { CareRow } from "@/screens/settings/care-row.tsx";
import { DeviceRow } from "@/screens/settings/device-row.tsx";
import { LockAfterRow } from "@/screens/settings/lock-after-row.tsx";
import { DevicesGroup } from "./devices-group.tsx";
import { BRAIN, workersHost } from "./pairing-data.ts";
import { DEVICE_WORDS, lockText, SERVER_WORDS } from "./settings-page-data.ts";
import { OpenRow } from "./settings-page-nest.tsx";
import { openLinkDevice } from "./settings-page-server.tsx";
import type { SettingsSample } from "./settings-page-state.ts";

export function DevicesPage({ sample }: { sample: SettingsSample }) {
  if (sample.fresh)
    return (
      <EmptyState
        title={DEVICE_WORDS.noneTitle}
        body={DEVICE_WORDS.noneBody}
        action={<Button onClick={openLinkDevice}>{SERVER_WORDS.link}</Button>}
      />
    );
  const waiting = sample.lines.length > 0 ? "waiting" : "all";
  return (
    <section>
      <DevicesGroup scene={sample.away ? "offline" : waiting} host={workersHost(BRAIN.account)} />
    </section>
  );
}

export function ThisDevicePage({ sample }: { sample: SettingsSample }) {
  const { finger, lines, update } = sample;
  return (
    <>
      <List>
        <OpenRow
          page="lock"
          icon={LockKeyIcon}
          title={DEVICE_WORDS.lock}
          sub={`${lockText(lockAfter())} · ${DEVICE_WORDS.finger(finger)}`}
        />
        <OpenRow
          page="unsent"
          icon={ArrowsClockwiseIcon}
          title={copy.settings.unsent}
          sub={lines.length ? DEVICE_WORDS.unsent(lines.length) : copy.sync.none}
        />
      </List>
      <List>
        <CareRow />
        <DeviceRow loaded={update.loaded} />
      </List>
    </>
  );
}

export function LockPage({ sample }: { sample: SettingsSample }) {
  const { finger, setFinger } = sample;
  return (
    <List>
      <LockAfterRow />
      <ListRow
        title={<span id="mock-fingerprint">{copy.settings.fingerprint}</span>}
        sub={copy.settings.fingerprintHint}
        end={
          <Switch on={finger} labelledBy="mock-fingerprint" onToggle={() => setFinger(!finger)} />
        }
      />
    </List>
  );
}

export function UnsentPage({ sample }: { sample: SettingsSample }) {
  const { away, lines, sync } = sample;
  if (!lines.length) return <EmptyState title={copy.sync.none} />;

  function send() {
    sync();
    toast(copy.sync.none);
  }

  return (
    <>
      <List label={copy.settings.unsent}>
        {lines.map((line) => (
          <ListRow key={line} title={line} />
        ))}
      </List>
      {!away && (
        <Button block onClick={send}>
          {copy.settings.syncNow}
        </Button>
      )}
    </>
  );
}
