import { PencilSimpleIcon, WarningIcon } from "@phosphor-icons/react";
import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { IconButton } from "@/components/icon-button/icon-button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { oneFieldSheet } from "@/components/one-field-sheet/one-field-sheet.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { sentence } from "@/lib/notes/facts.ts";
import { useShellLayout } from "@/shell/use-shell-layout.ts";
import { DeviceHero } from "./device-hero.tsx";
import { deviceStatus } from "./device-status.ts";
import type { LinkedDevice } from "./devices-data.ts";
import { DEVICES_WORDS } from "./devices-words.ts";
import { usePageNav } from "./settings-page-nest.tsx";
import type { Devices } from "./use-devices.ts";
import styles from "./devices-mock.module.css";

function deleteWords({ name, current }: LinkedDevice, unsent: number): string {
  if (!current) return DEVICES_WORDS.deleteOther(name);
  if (unsent === 0) return DEVICES_WORDS.deleteThis;
  return `${DEVICES_WORDS.deleteThis} ${DEVICES_WORDS.deleteAdds(unsent)}`;
}

export function DevicePage({ device, sample }: { device: LinkedDevice; sample: Devices }) {
  const { back } = usePageNav();
  const wide = useShellLayout() === "wide";
  const { name, type, linked, seen, current, run } = device;
  const unsent = current ? sample.unsent : 0;
  const { state } = deviceStatus(device, unsent);
  const failed = run === "notDeleted";

  async function rename() {
    const words = {
      title: DEVICES_WORDS.rename(name),
      label: DEVICES_WORDS.nameLabel,
      button: DEVICES_WORDS.renameYes,
    };
    const typed = await oneFieldSheet(words, name);
    if (typed && typed !== name) sample.rename(device.id, typed);
  }

  function remove() {
    sample.remove(device);
    back();
  }

  async function askToRemove() {
    const answer = await confirmSheet(DEVICES_WORDS.deleteAsk(name), deleteWords(device, unsent), [
      { id: "keep", label: DEVICES_WORDS.keep(name), variant: "outlined" },
      { id: "delete", label: DEVICES_WORDS.delete(name), variant: "danger" },
    ]);
    if (answer === "delete") remove();
  }

  return (
    <div className={styles.subpage}>
      <PageHeader
        glow={!wide}
        onBack={back}
        action={
          <IconButton
            icon={PencilSimpleIcon}
            label={DEVICES_WORDS.rename(name)}
            onClick={() => void rename()}
          />
        }
      />
      <DeviceHero
        as="h1"
        type={type}
        title={name}
        state={state}
        line={current && DEVICES_WORDS.thisDevice}
      />
      {failed && (
        <List>
          <ListRow
            variant="danger"
            icon={WarningIcon}
            title={DEVICES_WORDS.notDeleted}
            sub={DEVICES_WORDS.notDeletedBody(name)}
          />
        </List>
      )}
      {unsent > 0 && (
        <Banner
          tone="alert"
          message={DEVICES_WORDS.waitBody(unsent)}
          actionLabel={DEVICES_WORDS.send}
          onAction={sample.send}
        />
      )}
      <List label={DEVICES_WORDS.facts}>
        <ListRow title={DEVICES_WORDS.linked} end={sentence(linked)} />
        <ListRow title={DEVICES_WORDS.seen} end={sentence(seen)} />
        {current && <ListRow title={DEVICES_WORDS.notSent} end={String(unsent)} />}
      </List>
      <Button block variant="danger" onClick={failed ? remove : () => void askToRemove()}>
        {failed ? DEVICES_WORDS.deleteAgain : DEVICES_WORDS.delete(name)}
      </Button>
    </div>
  );
}
