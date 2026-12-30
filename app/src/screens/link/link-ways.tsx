import { KeyboardIcon, QrCodeIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { copy } from "@/content/index.ts";

export interface LinkWaysProps {
  scans: boolean;
  onPick: (way: "scan" | "code") => void;
}

export function LinkWays({ scans, onPick }: LinkWaysProps) {
  return (
    <>
      {scans && (
        <Button icon={QrCodeIcon} onClick={() => onPick("scan")}>
          {copy.pairing.scan}
        </Button>
      )}
      <Button
        variant={scans ? "outlined" : "primary"}
        icon={KeyboardIcon}
        onClick={() => onPick("code")}
      >
        {copy.pairing.codeTitle}
      </Button>
    </>
  );
}
