import {
  ArrowElbowDownRightIcon,
  ArrowRightIcon,
  InfoIcon,
  SkipForwardIcon,
  SparkleIcon,
  TrashIcon,
} from "@/components/icons/phosphor/index.ts";
import { MenuGroups } from "@/components/list/menu-groups.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { shownName } from "@/lib/notes/locks.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

export interface SortRunMenuProps {
  text: string;
  guess?: StoredNote;
  position: number;
  total: number;
  focusFirst?: boolean;
  onGuess: () => void;
  onElse: () => void;
  onSkip: () => void;
  onDetails: () => void;
  onDelete: () => void;
}

export function SortRunMenu(p: SortRunMenuProps) {
  const progress = copy.sort.progress(p.position, p.total);
  return (
    <>
      <SheetHead
        title={p.text}
        context={
          p.guess ? (
            <>
              <SparkleIcon aria-hidden /> {copy.sort.suggested} · {progress}
            </>
          ) : (
            progress
          )
        }
      />
      <MenuGroups
        focusFirst={p.focusFirst}
        groups={[
          [
            {
              id: "guess",
              icon: ArrowRightIcon,
              title: p.guess ? copy.sort.sortTo(shownName(p.guess).title) : copy.sort.pickSubject,
              variant: "primary",
              chevron: !p.guess,
              onClick: p.guess ? p.onGuess : p.onElse,
            },
            !!p.guess && {
              id: "else",
              icon: ArrowElbowDownRightIcon,
              title: copy.sort.somewhereElse,
              chevron: true,
              onClick: p.onElse,
            },
          ],
          [
            { id: "skip", icon: SkipForwardIcon, title: copy.sort.skip, onClick: p.onSkip },
            {
              id: "open",
              icon: InfoIcon,
              title: copy.common.getDetails,
              chevron: true,
              onClick: p.onDetails,
            },
          ],
          [
            {
              id: "archive",
              icon: TrashIcon,
              title: copy.common.delete,
              variant: "danger",
              onClick: p.onDelete,
            },
          ],
        ]}
      />
    </>
  );
}
