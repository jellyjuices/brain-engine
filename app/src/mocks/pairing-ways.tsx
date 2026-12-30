import { KeyboardIcon, QrCodeIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { LINK_WORDS } from "./pairing-words.ts";

export function PairingWays({ onPick }: { onPick: (way: "scan" | "code") => void }) {
  return (
    <>
      <Button icon={QrCodeIcon} onClick={() => onPick("scan")}>
        {LINK_WORDS.scan}
      </Button>
      <Button variant="outlined" icon={KeyboardIcon} onClick={() => onPick("code")}>
        {LINK_WORDS.type}
      </Button>
    </>
  );
}
