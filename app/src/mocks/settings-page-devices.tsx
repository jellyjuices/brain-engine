import { ArrowsClockwiseIcon, LockKeyIcon } from "@/components/icons/phosphor/index.ts";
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
import { ONLINE_WORDS } from "./go-online-data.ts";
import { DEVICE_WORDS, lockText } from "./settings-page-data.ts";
import { OpenRow, usePageNav, type PageTree } from "./settings-page-nest.tsx";
import type { SettingsSample } from "./settings-page-state.ts";
import { useDevicePages } from "./use-device-pages.tsx";

function NoDevicesPage() {
  const { open } = usePageNav();
  return (
    <EmptyState
      title={DEVICE_WORDS.noneTitle}
      body={DEVICE_WORDS.noneBody}
      action={<Button onClick={() => open("linkDevice")}>{ONLINE_WORDS.title}</Button>}
    />
  );
}

export function useSettingsDevices(sample: SettingsSample): PageTree {
  const { away, fresh, host, lines, sync } = sample;
  const linked = fresh ? "one" : "all";
  const pages = useDevicePages({
    scene: away ? "offline" : linked,
    host: host ?? "",
    unsent: { count: lines.length, send: sync },
  });
  if (host) return pages;
  return {
    devices: { ...pages.devices, summary: DEVICE_WORDS.none, body: <NoDevicesPage /> },
  };
}

export function AppSettingsPage({ sample }: { sample: SettingsSample }) {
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
          title={lines.length ? copy.common.syncing : copy.sync.allSynced}
          sub={lines.length ? DEVICE_WORDS.unsent(lines.length) : undefined}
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
  if (!lines.length) return <EmptyState title={copy.sync.allSynced} />;

  function send() {
    sync();
    toast(copy.sync.allSynced);
  }

  return (
    <>
      <List label={copy.common.syncing}>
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
