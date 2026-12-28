import { KeyboardIcon, QrCodeIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";

export function LinkWays({ onPick }: { onPick: (way: "scan" | "code") => void }) {
  return (
    <>
      <Button icon={QrCodeIcon} onClick={() => onPick("scan")}>
        {copy.pairing.scan}
      </Button>
      <Button variant="outlined" icon={KeyboardIcon} onClick={() => onPick("code")}>
        {copy.pairing.codeTitle}
      </Button>
    </>
  );
}
