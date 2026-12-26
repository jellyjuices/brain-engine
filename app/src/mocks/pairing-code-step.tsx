import { useId } from "react";
import { PairingCodeField } from "./pairing-code-field.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import type { PairingCode } from "./use-pairing-code.ts";
import page from "./pairing-page.module.css";

export function PairingCodeStep({ link }: { link: PairingCode }) {
  const status = useId();
  const checking = link.state === "checking";
  return (
    <div className={page.fields}>
      <PairingCodeField
        code={link.code}
        checking={checking}
        describedBy={status}
        onType={link.type}
      />
      <p id={status} role="status" className={page.status}>
        {checking && LINK_WORDS.checking}
      </p>
    </div>
  );
}
