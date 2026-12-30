import { CaretDownIcon } from "@/components/icons/phosphor/index.ts";
import { useState } from "react";
import { Icon } from "@/components/icon/icon.tsx";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { ListRow } from "@/components/list/list-row.tsx";
import { openSheet } from "@/components/sheet/open-sheet.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import {
  LOCK_AFTER_OPTIONS,
  lockAfter,
  setLockAfter,
  type LockAfterId,
} from "@/lib/lock/lock-after.ts";
import { copy } from "@/content/index.ts";

function pickLockAfter(current: LockAfterId) {
  return openSheet<LockAfterId>(copy.settings.lockAfter, (finish) => (
    <>
      <SheetHead title={copy.settings.lockAfter} />
      <MenuGroups
        groups={[
          LOCK_AFTER_OPTIONS.map((o) => ({
            id: o.id,
            title: copy.settings.lockAfterOptions[o.id],
            selected: o.id === current,
            onClick: () => finish(o.id),
          })),
        ]}
      />
    </>
  ));
}

export function LockAfterRow({ onChange }: { onChange?: () => void }) {
  const [current, setCurrent] = useState(lockAfter);

  async function choose() {
    const picked = await pickLockAfter(current);
    if (!picked) return;
    setLockAfter(picked);
    setCurrent(picked);
    onChange?.();
  }

  return (
    <ListRow
      title={copy.settings.lockAfter}
      sub={copy.settings.lockAfterHint}
      end={
        <>
          <span>{copy.settings.lockAfterOptions[current]}</span>
          <Icon icon={CaretDownIcon} />
        </>
      }
      onClick={() => void choose()}
    />
  );
}
