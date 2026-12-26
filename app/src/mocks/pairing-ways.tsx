import { KeyboardIcon, QrCodeIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { LINK_WORDS } from "./pairing-words.ts";

export function PairingWays({ onPick }: { onPick: (way: "scan" | "code") => void }) {
  return (
    <>
      <Button icon={QrCodeIcon} onClick={() => onPick("scan")}>
        {LINK_WORDS.scan}
      </Button>
      <Button variant="outlined" icon={KeyboardIcon} onClick={() => onPick("code")}>
        {LINK_WORDS.enter}
      </Button>
    </>
  );
}
