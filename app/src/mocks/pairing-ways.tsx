import { KeyboardIcon, QrCodeIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { LINK_WORDS } from "./pairing-words.ts";

async function mayDeleteAdds(): Promise<boolean> {
  const answer = await confirmSheet(LINK_WORDS.askTitle, LINK_WORDS.askBody, [
    { id: "keep", label: LINK_WORDS.askNo, variant: "outlined" },
    { id: "delete", label: LINK_WORDS.askYes, variant: "danger" },
  ]);
  return answer === "delete";
}

export interface PairingWaysProps {
  addsWait: boolean;
  onPick: (way: "scan" | "code") => void;
}

export function PairingWays({ addsWait, onPick }: PairingWaysProps) {
  async function pick(way: "scan" | "code") {
    if (!addsWait || (await mayDeleteAdds())) onPick(way);
  }

  return (
    <>
      <Button icon={QrCodeIcon} onClick={() => void pick("scan")}>
        {LINK_WORDS.scan}
      </Button>
      <Button variant="outlined" icon={KeyboardIcon} onClick={() => void pick("code")}>
        {LINK_WORDS.enter}
      </Button>
    </>
  );
}
