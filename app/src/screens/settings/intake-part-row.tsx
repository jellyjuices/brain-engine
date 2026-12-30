import { CaretDownIcon } from "@/components/icons/phosphor/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import type { WriteLevel } from "@/lib/sync/privacy-api.ts";
import { WRITE_LEVELS } from "./write-levels.ts";

function pickLevel(title: string, level: WriteLevel): Promise<WriteLevel | null> {
  return openSheet<WriteLevel>(title, (finish) => (
    <>
      <SheetHead title={title} />
      <MenuGroups
        groups={[
          WRITE_LEVELS.map((option) => ({
            ...option,
            selected: option.id === level,
            onClick: () => finish(option.id),
          })),
        ]}
      />
    </>
  ));
}

interface IntakePartRowProps {
  title: string;
  about: string;
  level: WriteLevel;
  onPick: (level: WriteLevel) => void;
}

export function IntakePartRow({ title, about, level, onPick }: IntakePartRowProps) {
  const picked = WRITE_LEVELS.find(({ id }) => id === level)!;

  async function change() {
    const next = await pickLevel(title, level);
    if (next && next !== level) onPick(next);
  }

  return (
    <ListRow
      title={title}
      sub={about}
      end={
        <>
          <Icon icon={picked.icon} />
          <span>{picked.title}</span>
          <Icon icon={CaretDownIcon} />
        </>
      }
      onClick={() => void change()}
    />
  );
}
