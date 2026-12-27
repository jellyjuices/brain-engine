import { useState } from "react";
import { ListRow } from "@/components/list/list-row.tsx";
import { Switch } from "@/components/switch/switch.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { toast } from "@/components/toast/toast-store.ts";
import { enroll, forget, isEnrolled } from "@/lib/lock/fingerprint.ts";
import { copy } from "@/content/index.ts";
import { useFingerprintSupport } from "./use-fingerprint-support.ts";

export function FingerprintRow({ onChange }: { onChange?: () => void }) {
  const supported = useFingerprintSupport();
  const [on, setOn] = useState(isEnrolled);

  async function toggle() {
    if (isEnrolled()) {
      const choice = await confirmSheet(
        copy.settings.fingerprintOffTitle,
        copy.settings.fingerprintOffBody,
        [
          { id: "off", label: copy.settings.turnOff, variant: "danger" },
          { id: "keep", label: copy.common.cancel, variant: "outlined" },
        ],
      );
      if (choice === "off") await forget();
    } else {
      const failure = await enroll();
      if (failure) toast(failure, { tone: "error" });
      else toast(copy.settings.fingerprintOn);
    }
    setOn(isEnrolled());
    onChange?.();
  }

  return (
    <ListRow
      hidden={!supported}
      title={<span id="fp-label">{copy.settings.fingerprint}</span>}
      sub={copy.settings.fingerprintHint}
      end={<Switch on={on} labelledBy="fp-label" onToggle={() => void toggle()} />}
    />
  );
}
