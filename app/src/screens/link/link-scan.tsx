import { useEffect, useEffectEvent, useRef, useState } from "react";
import { KeyboardIcon, ScanIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { EmptyState } from "@/components/empty-state/empty-state.tsx";
import { copy } from "@/content/index.ts";
import { codeFromAddress } from "@/lib/lock/link-code.ts";
import { watchForQr, type CameraProblem } from "@/lib/platform/qr-camera.ts";
import { LinkPage } from "./link-page.tsx";
import styles from "./link-scan.module.css";

export interface LinkScanProps {
  onScan: (code: string) => void;
  onType: () => void;
  onCancel: () => void;
}

export function LinkScan({ onScan, onType, onCancel }: LinkScanProps) {
  const video = useRef<HTMLVideoElement>(null);
  const [problem, setProblem] = useState<CameraProblem | null>(null);

  const onText = useEffectEvent((text: string) => {
    const code = codeFromAddress(text);
    if (code) onScan(code);
    return !!code;
  });
  const onProblem = useEffectEvent((found: CameraProblem | "unread") => {
    if (found === "unread") return onType();
    setProblem(found);
  });

  useEffect(
    () =>
      watchForQr(video.current!, {
        onText: (text) => onText(text),
        onProblem: (found) => onProblem(found),
      }),
    [],
  );

  return (
    <LinkPage view="scan" title={copy.pairing.scanTitle} onBack={problem ? onCancel : undefined}>
      {problem ? (
        <EmptyState
          title={problem === "denied" ? copy.pairing.cameraOff : copy.pairing.noCamera}
          action={
            <Button icon={KeyboardIcon} onClick={onType}>
              {copy.pairing.codeTitle}
            </Button>
          }
        />
      ) : (
        <div className={styles.scan}>
          <div className={styles.camera} aria-hidden="true">
            <video ref={video} className={styles.video} autoPlay muted playsInline />
            <ScanIcon weight="thin" className={styles.frame} />
          </div>
          <p className={styles.hint}>{copy.pairing.scanHint}</p>
          <Button block variant="outlined" onClick={onCancel}>
            {copy.common.cancel}
          </Button>
        </div>
      )}
    </LinkPage>
  );
}
