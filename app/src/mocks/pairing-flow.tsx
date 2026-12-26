import { useState } from "react";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import type { NewDevice } from "./devices-data.ts";
import { PairingCodeStep } from "./pairing-code-step.tsx";
import { WORKING_CODE } from "./pairing-data.ts";
import { PairingDone } from "./pairing-done.tsx";
import { PairingForm } from "./pairing-form.tsx";
import { PairingGuide } from "./pairing-guide.tsx";
import { PairingNotice } from "./pairing-notice.tsx";
import { PairingPage } from "./pairing-page.tsx";
import { PairingWelcome } from "./pairing-welcome.tsx";
import { LINK_WORDS, type LinkScene } from "./pairing-words.ts";
import { usePairingFlow } from "./use-pairing-flow.ts";

export interface PairingFlowProps {
  scene: LinkScene;
  code?: string;
  phoneName?: string;
  onEnd?: (device: NewDevice) => void;
}

export function PairingFlow({
  scene,
  code = WORKING_CODE,
  phoneName = "iPhone",
  onEnd,
}: PairingFlowProps) {
  const [opened, setOpened] = useState(false);
  const flow = usePairingFlow(scene, code, phoneName);
  const { step, device, link, page, go, onLinked, restart } = flow;
  const addsWait = scene === "waiting";
  const fromQr = scene === "qr" || scene === "safari";

  function onAgain() {
    restart();
    setOpened(false);
  }

  if (opened)
    return (
      <EmptyState
        title={LINK_WORDS.openTitle}
        body={LINK_WORDS.openBody}
        action={
          <Button variant="outlined" onClick={onEnd ? () => onEnd(device) : onAgain}>
            {onEnd ? LINK_WORDS.toFirst : LINK_WORDS.again}
          </Button>
        }
      />
    );

  const steps = {
    guide: <PairingGuide onStay={() => go("welcome")} />,
    notice: <PairingNotice addsWait={addsWait} onLink={() => go("code")} />,
    welcome: (
      <PairingWelcome
        scanned={fromQr ? code : undefined}
        checking={link.state === "checking"}
        onLink={() => (fromQr ? link.send(code) : go("code"))}
      />
    ),
    code: <PairingCodeStep link={link} />,
    name: <PairingForm suggested={device.name} onLinked={onLinked} />,
    done: <PairingDone name={device.name} addsCleared={addsWait} onOpen={() => setOpened(true)} />,
  };
  return <PairingPage {...page}>{steps[step]}</PairingPage>;
}
