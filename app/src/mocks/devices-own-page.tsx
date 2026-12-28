import { useState } from "react";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { PageHeader } from "@/components/page-header/page-header.tsx";
import { DeviceList } from "./device-list.tsx";
import type { DevicesScenario } from "./devices-data.ts";
import { PairOnePage } from "./pair-one-page.tsx";
import { SettingsTop } from "./settings-top.tsx";
import { useDevices } from "./use-devices.tsx";

export function DevicesOwnPage({ scenario }: { scenario: DevicesScenario }) {
  const state = useDevices(scenario);
  const [open, setOpen] = useState(false);
  if (state.shutOut) return <PairOnePage scenario="deleted" guess="My phone" />;
  if (open)
    return (
      <>
        <PageHeader title="Your devices" onBack={() => setOpen(false)} />
        <DeviceList scenario={scenario} state={state} />
      </>
    );
  return (
    <>
      <SettingsTop />
      <List>
        <ListRow
          title="Your devices"
          sub="Add a device or delete a lost one"
          chevron
          onClick={() => setOpen(true)}
        />
      </List>
    </>
  );
}
