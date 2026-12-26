import { CheckIcon, XIcon, type Icon as PhosphorIcon } from "@phosphor-icons/react";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { AI_WORDS } from "./settings-page-privacy-words.ts";

function EffectList({
  title,
  icon,
  effects,
}: {
  title: string;
  icon: PhosphorIcon;
  effects: string[];
}) {
  return (
    <section>
      <SectionHeader size="sm" title={title} />
      <List variant="ghost" label={title}>
        {effects.map((effect) => (
          <ListRow key={effect} size="sm" icon={icon} title={effect} />
        ))}
      </List>
    </section>
  );
}

export function turnOffAiSheet(): Promise<true | null> {
  return openSheet<true>(AI_WORDS.offAsk, (finish) => (
    <>
      <SheetHead title={AI_WORDS.offAsk} />
      <p>{AI_WORDS.offBody}</p>
      <EffectList title={AI_WORDS.stops} icon={XIcon} effects={AI_WORDS.stopped} />
      <EffectList title={AI_WORDS.stays} icon={CheckIcon} effects={AI_WORDS.staying} />
      <SheetActions>
        <Button autoFocus onClick={() => finish(true)}>
          {AI_WORDS.turnOff}
        </Button>
        <Button variant="outlined" onClick={() => finish(null)}>
          {AI_WORDS.keepOn}
        </Button>
      </SheetActions>
    </>
  ));
}
