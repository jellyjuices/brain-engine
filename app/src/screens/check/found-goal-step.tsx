import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { Icon } from "@/components/icon/icon.tsx";
import { SearchList, type SearchItem } from "@/components/search-list/search-list.tsx";
import { SheetHead } from "@/components/sheet/sheet-head.tsx";
import { kindLook } from "@/lib/notes/kinds.ts";
import type { StoredNote } from "@/lib/notes/model.ts";
import { copy } from "@/content/index.ts";

interface Props {
  goals: StoredNote[];
  current: string;
  onPick: (goal: string) => void;
  onBack: () => void;
}

function goalItem(path: string, title: string, current: string): SearchItem<string> {
  return {
    key: path || "none",
    value: path,
    match: title,
    row: { ...kindLook("goal"), title, end: path === current && <Icon icon={CheckIcon} /> },
  };
}

export function FoundGoalStep({ goals, current, onPick, onBack }: Props) {
  const items = [
    goalItem("", copy.found.noGoal, current),
    ...goals.map((g) => goalItem(g.path, g.title, current)),
  ];
  return (
    <>
      <SheetHead title={copy.found.pickGoal} onBack={onBack} />
      <SearchList placeholder={copy.found.searchGoals} items={items} onPick={onPick} />
    </>
  );
}
