import { CheckIcon } from "@/components/icons/phosphor/index.ts";
import { copy } from "@/content/index.ts";
import { Icon } from "../icon/icon.tsx";
import { VisuallyHidden } from "goose-ds";
import { ListDivider } from "./list-divider.tsx";
import { List } from "./list.tsx";
import { ListRow, type ListRowProps } from "./list-row.tsx";

export type MenuItem = Pick<
  ListRowProps,
  "icon" | "shape" | "title" | "sub" | "variant" | "chevron"
> & {
  id: string;
  selected?: boolean;
  onClick: () => void;
};

export interface MenuGroupsProps {
  groups: (MenuItem | false)[][];
  focusFirst?: boolean;
}

function CurrentMark() {
  return (
    <>
      <Icon icon={CheckIcon} />
      <VisuallyHidden>{copy.common.current}</VisuallyHidden>
    </>
  );
}

export function MenuGroups({ groups, focusFirst = true }: MenuGroupsProps) {
  const shown = groups
    .map((group) => group.filter((item): item is MenuItem => Boolean(item)))
    .filter((group) => group.length > 0);
  const first = shown[0]?.[0]?.id;
  const rows = shown.flatMap((group, i) => [
    ...(i > 0 ? [<ListDivider key={`divider-${i}`} />] : []),
    ...group.map(({ selected, ...item }) => (
      <ListRow
        key={item.id}
        {...item}
        end={selected && <CurrentMark />}
        autoFocus={focusFirst && item.id === first}
      />
    )),
  ]);
  return <List variant="menu">{rows}</List>;
}
