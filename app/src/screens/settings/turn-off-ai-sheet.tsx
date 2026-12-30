import { CheckIcon, XIcon, type Icon as PhosphorIcon } from "@/components/icons/phosphor/index.ts";
import { Button } from "@/components/button/button.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { SectionHeader } from "@/components/section-header/section-header.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetActions } from "@/components/sheet/sheet-actions.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { copy } from "@/content/index.ts";

interface EffectListProps {
  title: string;
  icon: PhosphorIcon;
  effects: string[];
}

function EffectList({ title, icon, effects }: EffectListProps) {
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
  const words = copy.privacy.ai;
  return openSheet<true>(words.offAsk, (finish) => (
    <>
      <SheetHead title={words.offAsk} />
      <p>{words.offBody}</p>
      <EffectList title={words.stops} icon={XIcon} effects={words.stopped} />
      <EffectList title={words.stays} icon={CheckIcon} effects={words.staying} />
      <SheetActions>
        <Button autoFocus onClick={() => finish(true)}>
          {words.turnOff}
        </Button>
        <Button variant="outlined" onClick={() => finish(null)}>
          {words.keepOn}
        </Button>
      </SheetActions>
    </>
  ));
}
