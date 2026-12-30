import { PencilSimpleIcon, WarningIcon } from "@/components/icons/phosphor/index.ts";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { copy } from "@/content/index.ts";
import { sentence } from "@/lib/notes/facts.ts";
import type { LinkedDevice } from "@/lib/sync/devices-api.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { DeviceHero } from "./device-hero.tsx";
import { askNewName, askToDelete } from "./device-sheets.ts";
import { deviceStatus } from "./device-status.ts";
import styles from "./devices.module.css";

export interface DeviceViewProps {
  device: LinkedDevice;
  unsent: number;
  onBack: () => void;
  onRename: (name: string) => void;
  onDelete: () => void;
  onSend: () => void;
}

function NotDeleted({ name }: { name: string }) {
  return (
    <List>
      <ListRow
        variant="danger"
        icon={WarningIcon}
        title={copy.devices.notDeleted}
        sub={copy.devices.notDeletedBody(name)}
      />
    </List>
  );
}

function DeviceFacts({ device, unsent }: Pick<DeviceViewProps, "device" | "unsent">) {
  const words = copy.devices;
  return (
    <List label={words.facts}>
      <ListRow title={words.linked} end={sentence(device.linked)} />
      <ListRow title={words.seen} end={sentence(device.seen)} />
      {device.current && <ListRow title={words.syncingTitle} end={String(unsent)} />}
    </List>
  );
}

export function DeviceView(props: DeviceViewProps) {
  const { device, onBack, onRename, onDelete, onSend } = props;
  const words = copy.devices;
  const wide = useShellLayout() === "wide";
  const { name, type, current, run } = device;
  const unsent = current ? props.unsent : 0;
  const failed = run === "notDeleted";

  async function rename() {
    const typed = await askNewName(name);
    if (typed && typed !== name) onRename(typed);
  }

  async function askFirst() {
    if (await askToDelete(device, unsent)) onDelete();
  }

  return (
    <div className={styles.subpage}>
      <PageHeader
        glow={!wide}
        onBack={onBack}
        action={
          <IconButton
            icon={PencilSimpleIcon}
            label={words.rename(name)}
            onClick={() => void rename()}
          />
        }
      />
      <DeviceHero
        as="h1"
        type={type}
        title={name}
        state={deviceStatus(device, unsent).state}
        line={current && words.thisDevice}
      />
      {failed && <NotDeleted name={name} />}
      {unsent > 0 && (
        <Banner
          tone="alert"
          message={words.syncingBody(unsent)}
          actionLabel={copy.settings.syncNow}
          onAction={onSend}
        />
      )}
      <DeviceFacts device={device} unsent={unsent} />
      <Button
        block
        variant="danger"
        disabled={run === "deleting"}
        onClick={failed ? onDelete : () => void askFirst()}
      >
        {failed ? copy.common.tryAgain : words.delete(name)}
      </Button>
    </div>
  );
}
