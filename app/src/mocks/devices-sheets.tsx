import { Banner } from "@/components/banner/banner.tsx";
import { Button } from "@/components/button/button.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";
import { DEVICES_WORDS, type PairedDevice } from "./devices-data.ts";
import { PairingCode } from "./pairing-code.tsx";
import { WAITING_ADDS } from "./pairing-data.ts";
import styles from "./pairing-mock.module.css";

export function addDeviceSheet(host: string, startEnded: boolean): Promise<true | null> {
  return openSheet<true>(DEVICES_WORDS.add, (finish) => (
    <>
      <SheetHead title={DEVICES_WORDS.add} />
      <PairingCode host={host} startEnded={startEnded} />
      <SheetActions>
        <Button block onClick={() => finish(true)}>
          {copy.common.done}
        </Button>
      </SheetActions>
    </>
  ));
}

export function deviceSheet(device: PairedDevice, addsWait: boolean): Promise<true | null> {
  return openSheet<true>(device.name, (finish) => (
    <>
      <SheetHead
        title={device.name}
        context={device.current ? DEVICES_WORDS.thisDevice : undefined}
      />
      <p className={styles.hint}>{DEVICES_WORDS.facts(device)}</p>
      <p className={styles.hint}>
        {device.current ? DEVICES_WORDS.thisBody : DEVICES_WORDS.otherBody}
      </p>
      {device.current && addsWait && (
        <Banner tone="alert" message={DEVICES_WORDS.waiting(WAITING_ADDS)} />
      )}
      <SheetActions>
        <Button block variant="danger" onClick={() => finish(true)}>
          {DEVICES_WORDS.delete(device.name)}
        </Button>
      </SheetActions>
    </>
  ));
}
