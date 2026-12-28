import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { copy } from "@/content/index.ts";
import {
  APP_ADDRESS,
  codeState,
  NEW_DEVICE,
  startDevices,
  type Device,
  type DevicesScenario,
} from "./devices-data.ts";
import { PairCode } from "./pair-code.tsx";

function deleteBody(device: Device, last: boolean): string {
  const loss = "Changes it has not synced are lost.";
  if (last) return `${loss} To open Brain again, get a code on your home server.`;
  if (device.current) return `${loss} To use it again, pair it with a new code.`;
  return `It stops working at once and starts clean. ${loss}`;
}

export function useDevices(scenario: DevicesScenario) {
  const [devices, setDevices] = useState(() => startDevices(scenario));
  const [failed, setFailed] = useState(scenario === "error");
  const [shutOut, setShutOut] = useState(false);

  async function add() {
    const title = "Add a device";
    const done = await openSheet<boolean>(title, (finish) => (
      <>
        <SheetHead title={title} />
        <p>Scan this with the new device&apos;s camera.</p>
        <PairCode address={APP_ADDRESS} start={codeState(scenario)} />
        <SheetActions>
          <Button block onClick={() => finish(true)}>
            {copy.common.done}
          </Button>
        </SheetActions>
      </>
    ));
    if (!done || devices.some((d) => d.id === NEW_DEVICE.id)) return;
    setDevices([...devices, NEW_DEVICE]);
    toast(`${NEW_DEVICE.name} is paired`);
  }

  async function remove(device: Device) {
    const choice = await confirmSheet(
      device.current ? "Delete this device?" : `Delete ${device.name}?`,
      deleteBody(device, devices.length === 1),
      [
        { id: "delete", label: "Delete device", variant: "danger" },
        { id: "keep", label: "Keep device", variant: "outlined" },
      ],
    );
    if (choice !== "delete") return;
    if (device.current) return setShutOut(true);
    setDevices(devices.filter((d) => d.id !== device.id));
    toast(`Deleted ${device.name}`, { tone: "deleted" });
  }

  return { devices, failed, shutOut, add, remove, retry: () => setFailed(false) };
}

export type Devices = ReturnType<typeof useDevices>;
