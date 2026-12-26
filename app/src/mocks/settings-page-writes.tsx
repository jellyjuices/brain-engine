import { CaretDownIcon } from "@phosphor-icons/react";
import { Icon } from "@/components/icon/icon.tsx";
import { List } from "@/components/list/list.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { WRITE_LEVELS, type IntakePart, type WriteLevel } from "./settings-page-privacy-data.ts";
import type { PrivacySample } from "./settings-page-privacy-state.ts";
import { WRITES_WORDS } from "./settings-page-privacy-words.ts";

function pickLevel({ title, level }: IntakePart) {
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

export function IntakeWritesPage({ privacy }: { privacy: PrivacySample }) {
  async function change(part: IntakePart) {
    const level = await pickLevel(part);
    if (level) privacy.setLevel(part.slug, level);
  }

  return (
    <List label={WRITES_WORDS.title}>
      {privacy.parts.map((part) => {
        const { icon, title } = WRITE_LEVELS.find(({ id }) => id === part.level)!;
        return (
          <ListRow
            key={part.slug}
            title={part.title}
            sub={part.about}
            end={
              <>
                <Icon icon={icon} />
                <span>{title}</span>
                <Icon icon={CaretDownIcon} />
              </>
            }
            onClick={() => void change(part)}
          />
        );
      })}
    </List>
  );
}
