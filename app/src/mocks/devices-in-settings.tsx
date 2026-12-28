import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { DeviceList } from "./device-list.tsx";
import type { DevicesScenario } from "./devices-data.ts";
import { PairOnePage } from "./pair-one-page.tsx";
import { SettingsTop } from "./settings-top.tsx";
import { useDevices } from "./use-devices.tsx";

export function DevicesInSettings({ scenario }: { scenario: DevicesScenario }) {
  const state = useDevices(scenario);
  if (state.shutOut) return <PairOnePage scenario="deleted" guess="My phone" />;
  return (
    <>
      <SettingsTop />
      <SectionHeader title="Your devices" />
      <DeviceList scenario={scenario} state={state} />
    </>
  );
}
