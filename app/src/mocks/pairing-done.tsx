import { Button } from "@/components/button/button.tsx";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import page from "./pairing-page.module.css";

export interface PairingDoneProps {
  name: string;
  addsCleared: boolean;
  onOpen: () => void;
}

export function PairingDone({ name, addsCleared, onOpen }: PairingDoneProps) {
  return (
    <div className={page.step}>
      <PairingTitle>{LINK_WORDS.doneTitle(name)}</PairingTitle>
      <p className={page.text}>{LINK_WORDS.doneBody}</p>
      {addsCleared && <p>{LINK_WORDS.doneCleared}</p>}
      <div className={page.foot}>
        <Button size="lg" block onClick={onOpen}>
          {LINK_WORDS.open}
        </Button>
      </div>
    </div>
  );
}
