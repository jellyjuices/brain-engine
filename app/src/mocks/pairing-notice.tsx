import { HouseIcon, TrashIcon, TrayIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { confirmSheet } from "@/components/sheet/confirm-sheet.tsx";
import { PairingFacts, type PairingFact } from "./pairing-facts.tsx";
import { PairingTitle } from "./pairing-title.tsx";
import { LINK_WORDS } from "./pairing-words.ts";
import page from "./pairing-page.module.css";

const DELETED: PairingFact[] = [
  { icon: HouseIcon, title: LINK_WORDS.goneSafe },
  { icon: TrashIcon, title: LINK_WORDS.goneLost },
];

const WAITING: PairingFact[] = [
  { icon: HouseIcon, title: LINK_WORDS.waitingSafe },
  { icon: TrayIcon, title: LINK_WORDS.waitingKept },
];

export interface PairingNoticeProps {
  addsWait: boolean;
  onLink: () => void;
}

export function PairingNotice({ addsWait, onLink }: PairingNoticeProps) {
  async function onAgain() {
    if (!addsWait) return onLink();
    const answer = await confirmSheet(LINK_WORDS.askTitle, LINK_WORDS.askBody, [
      { id: "keep", label: LINK_WORDS.askNo, variant: "outlined" },
      { id: "delete", label: LINK_WORDS.askYes, variant: "danger" },
    ]);
    if (answer === "delete") onLink();
  }

  return (
    <div className={page.step}>
      <PairingTitle>{addsWait ? LINK_WORDS.waitingTitle : LINK_WORDS.goneTitle}</PairingTitle>
      <p className={page.text}>{addsWait ? LINK_WORDS.waitingBody : LINK_WORDS.goneBody}</p>
      <PairingFacts
        label={addsWait ? LINK_WORDS.waitingTitle : LINK_WORDS.goneTitle}
        facts={addsWait ? WAITING : DELETED}
      />
      <div className={page.foot}>
        <Button size="lg" block onClick={() => void onAgain()}>
          {LINK_WORDS.linkAgain}
        </Button>
      </div>
    </div>
  );
}
